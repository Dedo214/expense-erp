const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const logger = require('./logger');

class PDFGenerator {
  constructor(options = {}) {
    this.doc = new PDFDocument({
      size: options.size || 'A4',
      layout: options.layout || 'portrait',
      margins: { top: 40, bottom: 40, left: 40, right: 40 },
      info: {
        Title: options.title || 'ERP Report',
        Author: 'ERP Expense Management System',
        Subject: options.subject || 'Financial Report',
      },
    });
    this.options = options;
    this.doc.registerFont('Cairo', path.join(__dirname, '../../assets/fonts/Cairo-Regular.ttf'));
    this.doc.registerFont('Cairo-Bold', path.join(__dirname, '../../assets/fonts/Cairo-Bold.ttf'));
  }

  pipe(writableStream) {
    this.doc.pipe(writableStream);
    return this;
  }

  addHeader(title, subtitle = '') {
    const { doc } = this;
    doc.fillColor('#C9A84C');
    doc.rect(40, 40, doc.page.width - 80, 4).fill();
    doc.fillColor('#0A0A0B');
    doc.rect(40, 44, doc.page.width - 80, 80).fill();

    doc.fillColor('#F0EDE8');
    doc.font('Cairo-Bold').fontSize(22).text(title, 60, 60, { align: 'center' });
    if (subtitle) {
      doc.font('Cairo').fontSize(12).fillColor('#9A9590').text(subtitle, 60, 90, { align: 'center' });
    }

    doc.fillColor('#C9A84C');
    doc.rect(40, 124, doc.page.width - 80, 1).fill();
    doc.y = 140;
    return this;
  }

  addFooter() {
    const { doc } = this;
    doc.on('pageAdded', () => {
      this._drawFooter();
    });
    this._drawFooter();
    return this;
  }

  _drawFooter() {
    const { doc } = this;
    const bottom = doc.page.height - 40;
    doc.fillColor('#C9A84C');
    doc.rect(40, bottom, doc.page.width - 80, 1).fill();
    doc.fillColor('#9A9590');
    doc.font('Cairo').fontSize(9);
    doc.text(
      `شركة المقاولات العامة - نظام إدارة المصروفات | الصفحة ${doc.bufferedPageRange().start + 1}`,
      60,
      bottom + 10,
      { align: 'center' }
    );
  }

  addTable(headers, data, options = {}) {
    const { doc } = this;
    const startX = 40;
    const tableWidth = doc.page.width - 80;
    const columnWidth = tableWidth / headers.length;
    const rowHeight = options.rowHeight || 24;
    let y = doc.y;

    if (y + (data.length + 1) * rowHeight > doc.page.height - 80) {
      doc.addPage();
      y = doc.y;
    }

    doc.fillColor('#1A1C1F');
    doc.rect(startX, y, tableWidth, rowHeight).fill();
    doc.fillColor('#C9A84C');
    doc.font('Cairo-Bold').fontSize(10);
    headers.forEach((header, i) => {
      doc.text(header, startX + i * columnWidth + 8, y + 6, {
        width: columnWidth - 12,
        align: 'center',
      });
    });
    y += rowHeight;

    data.forEach((row, rowIndex) => {
      if (y + rowHeight > doc.page.height - 80) {
        doc.addPage();
        y = doc.y;
        doc.fillColor('#1A1C1F');
        doc.rect(startX, y, tableWidth, rowHeight).fill();
        doc.fillColor('#C9A84C');
        doc.font('Cairo-Bold').fontSize(10);
        headers.forEach((header, i) => {
          doc.text(header, startX + i * columnWidth + 8, y + 6, {
            width: columnWidth - 12,
            align: 'center',
          });
        });
        y += rowHeight;
      }

      const bgColor = rowIndex % 2 === 0 ? '#111214' : '#1A1C1F';
      doc.fillColor(bgColor);
      doc.rect(startX, y, tableWidth, rowHeight).fill();
      doc.fillColor('#F0EDE8');
      doc.font('Cairo').fontSize(9);

      row.forEach((cell, i) => {
        doc.text(String(cell), startX + i * columnWidth + 8, y + 6, {
          width: columnWidth - 12,
          align: 'center',
        });
      });
      y += rowHeight;
    });
    doc.y = y + 10;
    return this;
  }

  addText(text, options = {}) {
    const { doc } = this;
    doc.font('Cairo').fontSize(options.size || 11).fillColor(options.color || '#F0EDE8');
    doc.text(text, 40, doc.y, {
      align: options.align || 'right',
      width: doc.page.width - 80,
      ...options,
    });
    return this;
  }

  addDivider() {
    const { doc } = this;
    doc.fillColor('#C9A84C').opacity(0.3);
    doc.rect(40, doc.y + 5, doc.page.width - 80, 1).fill();
    doc.opacity(1);
    doc.y += 15;
    return this;
  }

  addInfoBlock(label, value) {
    const { doc } = this;
    doc.font('Cairo').fontSize(11);
    doc.fillColor('#9A9590').text(`${label}: `, 40, doc.y, { continued: true });
    doc.fillColor('#F0EDE8').text(value, { align: 'right' });
    return this;
  }

  addInvoiceHeader(invoiceData) {
    const { doc } = this;
    const logoPath = path.join(__dirname, '../../assets/images/logo.png');
    if (fs.existsSync(logoPath)) {
      doc.image(logoPath, 40, 50, { width: 60 });
    }

    doc.fillColor('#C9A84C');
    doc.rect(40, 40, doc.page.width - 80, 4).fill();
    doc.fillColor('#0A0A0B');
    doc.rect(40, 44, doc.page.width - 80, 90).fill();

    doc.fillColor('#F0EDE8');
    doc.font('Cairo-Bold').fontSize(24).text(invoiceData.title || 'فاتورة', 60, 55, { align: 'center' });
    doc.font('Cairo').fontSize(12).fillColor('#C9A84C').text(`رقم: ${invoiceData.number}`, 60, 85, { align: 'center' });
    doc.font('Cairo').fontSize(11).fillColor('#9A9590').text(`التاريخ: ${invoiceData.date}`, 60, 108, { align: 'center' });

    doc.y = 150;
    return this;
  }

  end() {
    this.doc.end();
    return this;
  }

  static generateExpenseReport(expenses, title = 'تقرير المصروفات') {
    return new Promise((resolve, reject) => {
      const chunks = [];
      const pdf = new PDFGenerator({ title });
      pdf.doc.on('data', (chunk) => chunks.push(chunk));
      pdf.doc.on('end', () => resolve(Buffer.concat(chunks)));
      pdf.doc.on('error', reject);

      pdf.addHeader(title, 'شركة المقاولات العامة - نظام إدارة المصروفات');
      pdf.addInfoBlock('تاريخ التقرير', new Date().toLocaleDateString('ar-SA'));
      pdf.addDivider();
      pdf.addTable(
        ['المبلغ', 'الحالة', 'المشروع', 'النوع', 'الموظف', '#'],
        expenses.map((e, i) => [
          `${e.amount?.toLocaleString() || 0} ﷼`,
          e.status === 'approved' ? '✅ معتمد' : e.status === 'pending' ? '⏳ معلق' : '❌ مرفوض',
          e.project_name || '-',
          e.category_name || '-',
          e.employee_name || '-',
          String(i + 1),
        ])
      );
      pdf.addFooter();
      pdf.end();
    });
  }

  static generateSettlementReport(settlement) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      const pdf = new PDFGenerator({ title: 'كشف تسوية مالية' });
      pdf.doc.on('data', (chunk) => chunks.push(chunk));
      pdf.doc.on('end', () => resolve(Buffer.concat(chunks)));
      pdf.doc.on('error', reject);

      pdf.addInvoiceHeader({
        title: 'تسوية مالية',
        number: settlement.settlement_number,
        date: new Date().toLocaleDateString('ar-SA'),
      });

      pdf.addInfoBlock('الموظف', settlement.employee_name);
      pdf.addInfoBlock('المشروع', settlement.project_name || '-');
      pdf.addInfoBlock('الفترة', settlement.period_label);
      pdf.addDivider();

      pdf.addInfoBlock('إجمالي المصروفات', `${settlement.total_expenses?.toLocaleString() || 0} ﷼`);
      pdf.addInfoBlock('المعتمد', `${settlement.total_approved?.toLocaleString() || 0} ﷼`);
      pdf.addInfoBlock('المرفوض', `${settlement.total_rejected?.toLocaleString() || 0} ﷼`);
      pdf.addInfoBlock('المعلق', `${settlement.total_pending?.toLocaleString() || 0} ﷼`);
      pdf.addDivider();

      if (settlement.net_settlement >= 0) {
        pdf.addText(`صافي التسوية: ${settlement.net_settlement?.toLocaleString() || 0} ﷼ (مستحق للموظف)`, {
          size: 14,
          color: '#2ECC71',
        });
      } else {
        pdf.addText(`صافي التسوية: ${Math.abs(settlement.net_settlement)?.toLocaleString() || 0} ﷼ (مستحق على الموظف)`, {
          size: 14,
          color: '#E74C3C',
        });
      }

      pdf.addFooter();
      pdf.end();
    });
  }
}

module.exports = PDFGenerator;
