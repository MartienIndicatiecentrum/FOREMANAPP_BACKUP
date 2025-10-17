/**
 * Test Data Generator
 *
 * Generates realistic test data for automatic workflow testing
 */

import { addDays, format, startOfWeek } from 'date-fns';
import { nl } from 'date-fns/locale';

/**
 * Common Dutch construction worker names
 */
const DUTCH_NAMES = [
  'Jan de Vries', 'Piet Bakker', 'Henk van Dijk', 'Klaas Visser',
  'Willem Jansen', 'Dirk Smit', 'Jaap de Jong', 'Arie Mulder',
  'Cor van den Berg', 'Gert Bos', 'Hans Vos', 'Marco de Wit'
];

/**
 * Common construction functions
 */
const FUNCTIONS = [
  'Timmerman', 'Metselaar', 'Vloerlegger', 'Stukadoor',
  'Loodgieter', 'Elektricien', 'Schilder', 'Tegelzetter'
];

/**
 * Common construction materials/equipment
 */
const MATERIALS = [
  { name: 'Graafmachine', unit: 'dag' },
  { name: 'Kraan', unit: 'dag' },
  { name: 'Steiger', unit: 'm2' },
  { name: 'Trilplaat', unit: 'dag' },
  { name: 'Hoogwerker', unit: 'dag' },
  { name: 'Kipper', unit: 'dag' },
  { name: 'Betonmolen', unit: 'dag' },
  { name: 'Aggregaat', unit: 'dag' }
];

/**
 * Generate random test timesheet data
 */
export const generateTestTimesheetData = () => {
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });

  // Generate 3-5 employee entries
  const employeeCount = 3 + Math.floor(Math.random() * 3);
  const entries = Array.from({ length: employeeCount }, (_, i) => {
    const hours = 8 + Math.floor(Math.random() * 3); // 8-10 hours
    const overtime = Math.random() > 0.7 ? 2 : 0; // 30% chance of overtime

    return {
      employee_name: DUTCH_NAMES[i % DUTCH_NAMES.length],
      function: FUNCTIONS[i % FUNCTIONS.length],
      hours: hours + overtime,
      regular_hours: hours,
      overtime_hours: overtime
    };
  });

  // Generate 1-3 material entries
  const materialCount = 1 + Math.floor(Math.random() * 3);
  const materials = Array.from({ length: materialCount }, (_, i) => {
    const material = MATERIALS[i % MATERIALS.length];
    return {
      name: material.name,
      quantity: 1,
      unit: material.unit
    };
  });

  return {
    date: format(weekStart, 'yyyy-MM-dd'),
    entries,
    materials,
    notes: 'Automatisch gegenereerde test dagstaat voor workflow testing'
  };
};

/**
 * Generate test project data
 * Matches actual DB schema: name, code, description, client_id, active
 */
export const generateTestProject = () => {
  return {
    name: `Test Project ${format(new Date(), 'yyyy-MM-dd HH:mm')}`,
    code: `PRJ-${Date.now().toString().slice(-6)}`,
    description: 'Automatisch gegenereerd test project voor workflow testing'
  };
};

/**
 * Generate test weekly statement data
 */
export const generateTestWeeklyStatement = (projectId: string) => {
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const year = weekStart.getFullYear();
  const weekNumber = getWeekNumber(weekStart);

  return {
    project_id: projectId,
    year,
    week_number: weekNumber,
    description: `Test afrekenstaat week ${weekNumber} - ${year}`
  };
};

/**
 * Generate test work order data
 */
export const generateTestWorkOrder = (statementId: string) => {
  return {
    statement_id: statementId,
    client_email: 'test.client@voormanapp.test',
    description: 'Automatisch gegenereerde test opdrachtbon',
    due_date: format(addDays(new Date(), 7), 'yyyy-MM-dd'),
    notes: 'Test opdrachtbon voor workflow automatisering'
  };
};

/**
 * Get ISO week number
 */
const getWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
};

/**
 * Get random item from array
 */
const getRandomItem = <T>(array: T[]): T => {
  return array[Math.floor(Math.random() * array.length)];
};

/**
 * Generate realistic test signature data
 */
export const generateTestSignature = () => {
  // Generate a simple SVG path for signature
  const points = 20;
  const width = 400;
  const height = 200;

  let path = `M ${Math.random() * 50 + 50} ${height / 2}`;
  for (let i = 0; i < points; i++) {
    const x = (i / points) * (width - 100) + 50;
    const y = height / 2 + (Math.random() - 0.5) * 60;
    path += ` L ${x} ${y}`;
  }

  return `data:image/svg+xml,${encodeURIComponent(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <path d="${path}" stroke="black" stroke-width="2" fill="none"/>
    </svg>
  `)}`;
};

/**
 * Generate test client data
 */
export const generateTestClient = () => {
  return {
    company_name: 'Test Klant BV',
    email: 'test.client@voormanapp.test',
    contact_person: 'Test Contact Persoon',
    phone: '06-12345678'
  };
};

/**
 * Wait for specified milliseconds
 */
export const wait = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

/**
 * Generate test rate card data
 */
export const generateTestRateCard = () => {
  return {
    function: 'Timmerman',
    hourly_rate: 45.00,
    overtime_rate: 67.50
  };
};

/**
 * Generate test employee data
 */
export const generateTestEmployee = () => {
  return {
    full_name: getRandomItem(DUTCH_NAMES),
    function: getRandomItem(FUNCTIONS),
    hourly_rate: 40 + Math.floor(Math.random() * 20),
    email: `test.employee.${Date.now()}@voormanapp.test`
  };
};
