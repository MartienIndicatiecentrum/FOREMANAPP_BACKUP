import { supabase } from '@/integrations/supabase/client';

export async function generateWorkOrderNumber(): Promise<string> {
  try {
    // Get current year
    const year = new Date().getFullYear();
    
    // Get the highest existing work order number for this year
    const { data: existingNumbers, error } = await supabase
      .from('work_orders')
      .select('work_order_number')
      .like('work_order_number', `WO-${year}-%`)
      .order('work_order_number', { ascending: false })
      .limit(1);

    if (error) {
      console.warn('Error fetching existing work order numbers:', error);
      // Fallback: use timestamp-based number
      return `WO-${year}-${Date.now().toString().slice(-4)}`;
    }

    if (existingNumbers && existingNumbers.length > 0) {
      // Extract the number part and increment
      const lastNumber = existingNumbers[0].work_order_number;
      const match = lastNumber.match(/WO-\d{4}-(\d{4})/);
      
      if (match) {
        const nextNumber = parseInt(match[1]) + 1;
        return `WO-${year}-${nextNumber.toString().padStart(4, '0')}`;
      }
    }

    // First work order of the year
    return `WO-${year}-0001`;
    
  } catch (error) {
    console.error('Error generating work order number:', error);
    // Fallback: use timestamp-based number
    const year = new Date().getFullYear();
    return `WO-${year}-${Date.now().toString().slice(-4)}`;
  }
}
