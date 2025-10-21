import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';

// Register fonts (optional - using default fonts for now)
// Font.register({ family: 'Roboto', src: 'path/to/roboto.ttf' });

interface WorkOrderPDFProps {
  workOrder: {
    work_order_number: string;
    status: string;
    total_costs: number;
    btw_percentage: number;
    btw_amount: number;
    total_including_btw: number;
    sent_at: string | null;
    approved_at: string | null;
    rejected_at: string | null;
    created_at: string;
  };
  weeklyStatement: {
    week_number: number;
    year: number;
    week_start: string;
    week_end: string;
    total_hours: number;
    total_staff_costs: number;
    total_machine_costs: number;
  };
  project: {
    name: string;
    location?: string;
  };
  client: {
    name: string;
    address?: string;
    postal_code?: string;
    city?: string;
    kvk?: string;
    btw_number?: string;
  };
  company: {
    name: string;
    address: string;
    postal_code: string;
    city: string;
    phone: string;
    email: string;
    kvk: string;
    btw_number: string;
    iban: string;
  };
  isInvoice?: boolean;
}

// Create styles
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: 'Helvetica',
    backgroundColor: '#ffffff',
  },
  // Header
  header: {
    marginBottom: 30,
    borderBottom: 2,
    borderBottomColor: '#2563eb',
    paddingBottom: 15,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  companyInfo: {
    flex: 1,
  },
  companyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 5,
  },
  companyDetails: {
    fontSize: 9,
    lineHeight: 1.4,
    color: '#4b5563',
  },
  documentInfo: {
    flex: 1,
    alignItems: 'flex-end',
  },
  documentTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e3a8a',
    marginBottom: 5,
  },
  documentNumber: {
    fontSize: 12,
    color: '#2563eb',
    marginBottom: 3,
  },
  documentDate: {
    fontSize: 9,
    color: '#6b7280',
  },
  // Watermark
  watermark: {
    position: 'absolute',
    fontSize: 60,
    color: '#f3f4f6',
    transform: 'rotate(-45deg)',
    top: '40%',
    left: '20%',
    opacity: 0.3,
    fontWeight: 'bold',
  },
  // Client section
  clientSection: {
    marginTop: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  clientDetails: {
    fontSize: 10,
    lineHeight: 1.5,
    color: '#374151',
  },
  clientName: {
    fontWeight: 'bold',
    marginBottom: 3,
  },
  // Project section
  projectSection: {
    marginBottom: 20,
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 4,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: '#e5e7eb',
  },
  projectRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  projectLabel: {
    width: 100,
    fontSize: 9,
    color: '#6b7280',
  },
  projectValue: {
    flex: 1,
    fontSize: 10,
    color: '#1f2937',
    fontWeight: 'bold',
  },
  // Cost breakdown
  costSection: {
    marginTop: 20,
    marginBottom: 20,
  },
  table: {
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1e40af',
    padding: 8,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  tableHeaderCell: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: '#e5e7eb',
    padding: 8,
    minHeight: 30,
    alignItems: 'center',
  },
  tableRowAlt: {
    backgroundColor: '#f9fafb',
  },
  tableCell: {
    fontSize: 10,
    color: '#374151',
  },
  tableCellRight: {
    textAlign: 'right',
  },
  // Width classes for table columns
  col50: {
    width: '50%',
  },
  col25: {
    width: '25%',
  },
  // Totals section
  totalsSection: {
    marginTop: 15,
    marginLeft: 'auto',
    width: '50%',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 6,
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: '#e5e7eb',
  },
  totalLabel: {
    fontSize: 10,
    color: '#6b7280',
  },
  totalValue: {
    fontSize: 10,
    color: '#1f2937',
    fontWeight: 'bold',
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: '#eff6ff',
    borderRadius: 4,
    marginTop: 5,
  },
  grandTotalLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1e40af',
  },
  grandTotalValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e40af',
  },
  // Signature section
  signatureSection: {
    marginTop: 40,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    borderTopColor: '#e5e7eb',
  },
  signatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  signatureBox: {
    width: '45%',
  },
  signatureLabel: {
    fontSize: 9,
    color: '#6b7280',
    marginBottom: 30,
  },
  signatureLine: {
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    borderTopColor: '#9ca3af',
    marginBottom: 5,
  },
  signatureName: {
    fontSize: 9,
    color: '#4b5563',
    textAlign: 'center',
  },
  // Footer
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    borderTopColor: '#e5e7eb',
    paddingTop: 10,
  },
  footerText: {
    fontSize: 8,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 1.4,
  },
  // Status badge
  statusBadge: {
    display: 'inline-block',
    padding: '4 8',
    borderRadius: 3,
    fontSize: 9,
    fontWeight: 'bold',
    marginTop: 5,
  },
  statusApproved: {
    backgroundColor: '#dcfce7',
    color: '#166534',
  },
  statusDraft: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
  },
  statusSent: {
    backgroundColor: '#dbeafe',
    color: '#1e40af',
  },
  // Terms section
  termsSection: {
    marginTop: 30,
    marginBottom: 40,
  },
  termsText: {
    fontSize: 8,
    color: '#6b7280',
    lineHeight: 1.5,
    marginBottom: 5,
  },
});

export const WorkOrderPDF: React.FC<WorkOrderPDFProps> = ({
  workOrder,
  weeklyStatement,
  isInvoice = false,
  project,
  client,
  company,
}) => {
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  const getStatusText = (status: string): string => {
    switch (status) {
      case 'DRAFT':
        return 'CONCEPT';
      case 'SENT':
        return 'VERZONDEN';
      case 'APPROVED':
        return 'GOEDGEKEURD';
      case 'REJECTED':
        return 'AFGEWEZEN';
      case 'EXPIRED':
        return 'VERLOPEN';
      default:
        return status;
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return styles.statusApproved;
      case 'DRAFT':
        return styles.statusDraft;
      case 'SENT':
        return styles.statusSent;
      default:
        return styles.statusDraft;
    }
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Watermark for DRAFT */}
        {workOrder.status === 'DRAFT' && (
          <Text style={styles.watermark}>CONCEPT</Text>
        )}

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.companyInfo}>
              <Text style={styles.companyName}>{company.name}</Text>
              <Text style={styles.companyDetails}>{company.address}</Text>
              <Text style={styles.companyDetails}>
                {company.postal_code} {company.city}
              </Text>
              <Text style={styles.companyDetails}>
                Tel: {company.phone} | Email: {company.email}
              </Text>
              <Text style={styles.companyDetails}>
                KVK: {company.kvk} | BTW: {company.btw_number}
              </Text>
            </View>

            <View style={styles.documentInfo}>
              <Text style={styles.documentTitle}>{isInvoice ? 'FACTUUR' : 'OPDRACHTBON'}</Text>
              <Text style={styles.documentNumber}>{workOrder.work_order_number}</Text>
              <Text style={styles.documentDate}>
                Datum: {format(new Date(isInvoice ? (workOrder.approved_at || workOrder.created_at) : workOrder.created_at), 'd MMMM yyyy', { locale: nl })}
              </Text>
              <View style={[styles.statusBadge, getStatusStyle(workOrder.status)]}>
                <Text>{getStatusText(workOrder.status)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Client Information */}
        <View style={styles.clientSection}>
          <Text style={styles.sectionTitle}>Opdrachtgever</Text>
          <View style={styles.clientDetails}>
            <Text style={styles.clientName}>{client.name}</Text>
            {client.address && <Text>{client.address}</Text>}
            {client.postal_code && client.city && (
              <Text>
                {client.postal_code} {client.city}
              </Text>
            )}
            {client.kvk && <Text>KVK: {client.kvk}</Text>}
            {client.btw_number && <Text>BTW: {client.btw_number}</Text>}
          </View>
        </View>

        {/* Project Information */}
        <View style={styles.projectSection}>
          <Text style={styles.sectionTitle}>Projectinformatie</Text>
          <View style={styles.projectRow}>
            <Text style={styles.projectLabel}>Project:</Text>
            <Text style={styles.projectValue}>{project.name}</Text>
          </View>
          {project.location && (
            <View style={styles.projectRow}>
              <Text style={styles.projectLabel}>Locatie:</Text>
              <Text style={styles.projectValue}>{project.location}</Text>
            </View>
          )}
          <View style={styles.projectRow}>
            <Text style={styles.projectLabel}>Periode:</Text>
            <Text style={styles.projectValue}>
              Week {weeklyStatement.week_number} - {weeklyStatement.year}
            </Text>
          </View>
          <View style={styles.projectRow}>
            <Text style={styles.projectLabel}>Datum:</Text>
            <Text style={styles.projectValue}>
              {format(new Date(weeklyStatement.week_start), 'd MMM', { locale: nl })} t/m{' '}
              {format(new Date(weeklyStatement.week_end), 'd MMM yyyy', { locale: nl })}
            </Text>
          </View>
        </View>

        {/* Cost Breakdown */}
        <View style={styles.costSection}>
          <Text style={styles.sectionTitle}>Kostenspecificatie</Text>

          <View style={styles.table}>
            {/* Table Header */}
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCell, styles.col50]}>Omschrijving</Text>
              <Text style={[styles.tableHeaderCell, styles.col25, styles.tableCellRight]}>
                Uren
              </Text>
              <Text style={[styles.tableHeaderCell, styles.col25, styles.tableCellRight]}>
                Bedrag
              </Text>
            </View>

            {/* Staff Costs Row */}
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.col50]}>Personeelskosten</Text>
              <Text style={[styles.tableCell, styles.col25, styles.tableCellRight]}>
                {weeklyStatement.total_hours.toFixed(2)}
              </Text>
              <Text style={[styles.tableCell, styles.col25, styles.tableCellRight]}>
                {formatCurrency(weeklyStatement.total_staff_costs)}
              </Text>
            </View>

            {/* Machine Costs Row */}
            <View style={[styles.tableRow, styles.tableRowAlt]}>
              <Text style={[styles.tableCell, styles.col50]}>Materieelkosten</Text>
              <Text style={[styles.tableCell, styles.col25, styles.tableCellRight]}>-</Text>
              <Text style={[styles.tableCell, styles.col25, styles.tableCellRight]}>
                {formatCurrency(weeklyStatement.total_machine_costs)}
              </Text>
            </View>
          </View>

          {/* Totals */}
          <View style={styles.totalsSection}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotaal</Text>
              <Text style={styles.totalValue}>{formatCurrency(workOrder.total_costs)}</Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>BTW ({workOrder.btw_percentage}%)</Text>
              <Text style={styles.totalValue}>{formatCurrency(workOrder.btw_amount)}</Text>
            </View>

            <View style={styles.grandTotalRow}>
              <Text style={styles.grandTotalLabel}>Totaal incl. BTW</Text>
              <Text style={styles.grandTotalValue}>
                {formatCurrency(workOrder.total_including_btw)}
              </Text>
            </View>
          </View>
        </View>

        {/* Terms and Conditions */}
        <View style={styles.termsSection}>
          <Text style={styles.sectionTitle}>Betalingsvoorwaarden</Text>
          <Text style={styles.termsText}>
            • Betaling binnen 30 dagen na factuurdatum
          </Text>
          <Text style={styles.termsText}>
            • Bij niet tijdige betaling zijn wij gerechtigd de wettelijke rente in rekening te
            brengen
          </Text>
          <Text style={styles.termsText}>
            • Reclames dienen binnen 8 dagen na factuurdatum schriftelijk te worden ingediend
          </Text>
        </View>

        {/* Signature Section */}
        {workOrder.status === 'APPROVED' && workOrder.approved_at && (
          <View style={styles.signatureSection}>
            <Text style={styles.sectionTitle}>Goedkeuring</Text>
            <View style={styles.signatureRow}>
              <View style={styles.signatureBox}>
                <Text style={styles.signatureLabel}>Namens opdrachtgever:</Text>
                <View style={styles.signatureLine} />
                <Text style={styles.signatureName}>
                  Digitaal goedgekeurd op{' '}
                  {format(new Date(workOrder.approved_at), 'd MMMM yyyy, HH:mm', { locale: nl })}
                </Text>
              </View>

              <View style={styles.signatureBox}>
                <Text style={styles.signatureLabel}>Namens opdrachtnemer:</Text>
                <View style={styles.signatureLine} />
                <Text style={styles.signatureName}>{company.name}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {company.name} | {company.address}, {company.postal_code} {company.city}
          </Text>
          <Text style={styles.footerText}>
            IBAN: {company.iban} | KVK: {company.kvk} | BTW: {company.btw_number}
          </Text>
        </View>
      </Page>
    </Document>
  );
};

export default WorkOrderPDF;
