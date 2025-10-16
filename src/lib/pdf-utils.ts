import { pdf } from '@react-pdf/renderer';
import { ReactElement } from 'react';

/**
 * Generate and download a PDF from a React component
 * @param component - React-PDF Document component
 * @param filename - Name for the downloaded file
 */
export const downloadPDF = async (component: ReactElement, filename: string): Promise<void> => {
  try {
    // Generate PDF blob
    const blob = await pdf(component).toBlob();

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();

    // Cleanup
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Kon PDF niet genereren');
  }
};

/**
 * Generate a PDF blob without downloading
 * @param component - React-PDF Document component
 * @returns PDF as Blob
 */
export const generatePDFBlob = async (component: ReactElement): Promise<Blob> => {
  try {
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
