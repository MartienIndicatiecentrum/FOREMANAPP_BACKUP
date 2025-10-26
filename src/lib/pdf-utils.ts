import { ReactElement } from 'react';

/**
 * Lazy load the @react-pdf/renderer library
 * This prevents the 1.5MB library from being in the initial bundle
 * Only loads when PDF generation is actually needed
 */
const loadPDFLibrary = async () => {
  console.log('[pdf-utils] Lazy loading @react-pdf/renderer...');
  const { pdf } = await import('@react-pdf/renderer');
  console.log('[pdf-utils] @react-pdf/renderer loaded successfully');
  return { pdf };
};

/**
 * Generate and download a PDF from a React component
 * @param component - React-PDF Document component
 * @param filename - Name for the downloaded file
 */
export const downloadPDF = async (component: ReactElement, filename: string): Promise<void> => {
  try {
    console.log('[pdf-utils] Starting PDF blob generation...');

    // Lazy load PDF library
    const { pdf } = await loadPDFLibrary();

    // Create a timeout promise
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error('PDF genereren timeout na 25 seconden'));
      }, 25000); // 25 second timeout (slightly less than component timeout)
    });

    // Race between PDF generation and timeout
    const blob = await Promise.race([
      pdf(component).toBlob(),
      timeoutPromise
    ]);

    console.log('[pdf-utils] PDF blob generated, size:', blob.size, 'bytes');

    // Create download link
    console.log('[pdf-utils] Creating download link...');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();

    console.log('[pdf-utils] Download triggered for:', filename);

    // Cleanup
    URL.revokeObjectURL(url);
    console.log('[pdf-utils] Cleanup complete');
  } catch (error: any) {
    console.error('[pdf-utils] Error generating PDF:', error);
    console.error('[pdf-utils] Error message:', error?.message);
    console.error('[pdf-utils] Error stack:', error?.stack);
    throw new Error(error?.message || 'Kon PDF niet genereren');
  }
};

/**
 * Generate a PDF blob without downloading
 * @param component - React-PDF Document component
 * @returns PDF as Blob
 */
export const generatePDFBlob = async (component: ReactElement): Promise<Blob> => {
  try {
    // Lazy load PDF library
    const { pdf } = await loadPDFLibrary();
    return await pdf(component).toBlob();
  } catch (error) {
    console.error('Error generating PDF blob:', error);
    throw new Error('Kon PDF niet genereren');
  }
};

/**
 * Upload PDF to Supabase Storage
 * @param blob - PDF blob
 * @param bucket - Supabase storage bucket name
 * @param path - File path in bucket
 * @param supabase - Supabase client
 * @returns Public URL of uploaded file
 */
export const uploadPDFToStorage = async (
  blob: Blob,
  bucket: string,
  path: string,
  supabase: any
): Promise<string> => {
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, blob, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (error) throw error;

    // Get public URL
    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(path);

    return urlData.publicUrl;
  } catch (error) {
    console.error('Error uploading PDF:', error);
    throw new Error('Kon PDF niet uploaden naar storage');
  }
};
