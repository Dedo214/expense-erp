const ExcelJS = require('exceljs');
const logger = require('./logger');

class ExcelGenerator {
  static async generateReport(data, columns, sheetName = 'Report', options = {}) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'ERP Expense Management System';
    workbook.created = new Date();

    const themeColor = 'C9A84C';
    const ws = workbook.addWorksheet(sheetName, {
      views: [{ rightToLeft: options.rtl !== false }],
    });

    ws.columns = columns.map((col) => ({
      header: col.label,
      key: col.key,
      width: col.width || 15,
      style: { font: { name: 'Cairo', size: 11 } },
    }));

    const titleRow = ws.addRow([options.title || sheetName]);
    ws.mergeCells(1, 1, 1, columns.length);
    titleRow.font = { name: 'Cairo', size: 16, bold: true, color: { argb: themeColor } };
    titleRow.alignment = { horizontal: 'center' };

    if (options.subtitle) {
      const subtitleRow = ws.addRow([options.subtitle]);
      ws.mergeCells(2, 1, 2, columns.length);
      subtitleRow.font = { name: 'Cairo', size: 11, color: { argb: '9A9590' } };
      subtitleRow.alignment = { horizontal: 'center' };
    }

    const headerRow = ws.addRow(columns.map((c) => c.label));
    headerRow.font = { name: 'Cairo', bold: true, size: 11, color: { argb: 'FFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1A1C1F' } };
    headerRow.alignment = { horizontal: 'center' };
    headerRow.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: themeColor } },
        bottom: { style: 'thin', color: { argb: themeColor } },
      };
    });

    data.forEach((row, index) => {
      const dataRow = ws.addRow(columns.map((col) => row[col.key] ?? ''));
      if (index % 2 === 0) {
        dataRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F5F3EF' } };
      }
      dataRow.font = { name: 'Cairo', size: 10 };
      dataRow.alignment = { horizontal: 'center' };
    });

    if (options.summary) {
      ws.addRow([]);
      const summaryRow = ws.addRow(options.summary);
      summaryRow.font = { name: 'Cairo', bold: true, size: 11, color: { argb: themeColor } };
    }

    ws.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'E0D5C0' } },
          bottom: { style: 'thin', color: { argb: 'E0D5C0' } },
          left: { style: 'thin', color: { argb: 'E0D5C0' } },
          right: { style: 'thin', color: { argb: 'E0D5C0' } },
        };
      });
    });

    return workbook;
  }

  static async exportToBuffer(workbook) {
    return workbook.xlsx.writeBuffer();
  }

  static async exportToFile(workbook, filePath) {
    await workbook.xlsx.writeFile(filePath);
    return filePath;
  }

  static async importFromFile(filePath) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);
    const ws = workbook.worksheets[0];
    const rows = [];

    ws.eachRow((row, rowNumber) => {
      if (rowNumber > (ws.getRow(1).getCell(1).value ? 2 : 1)) {
        const rowData = {};
        row.eachCell((cell, colNumber) => {
          const header = ws.getRow(1).getCell(colNumber).value;
          rowData[header] = cell.value;
        });
        rows.push(rowData);
      }
    });

    return rows;
  }

  static async generateExpensesExcel(expenses) {
    const workbook = await ExcelGenerator.generateReport(
      expenses.map((e) => ({
        employee: e.employee_name,
        type: e.category_name,
        amount: `${e.amount?.toLocaleString() || 0} ﷼`,
        project: e.project_name || '-',
        date: e.expense_date ? new Date(e.expense_date).toLocaleDateString('ar-SA') : '-',
        payment: e.payment_method,
        status: e.status === 'approved' ? 'معتمد' : e.status === 'pending' ? 'معلق' : 'مرفوض',
        invoice: e.invoice_number || '-',
      })),
      [
        { label: 'الموظف', key: 'employee', width: 20 },
        { label: 'النوع', key: 'type', width: 18 },
        { label: 'المبلغ', key: 'amount', width: 15 },
        { label: 'المشروع', key: 'project', width: 20 },
        { label: 'التاريخ', key: 'date', width: 15 },
        { label: 'طريقة الدفع', key: 'payment', width: 12 },
        { label: 'الحالة', key: 'status', width: 10 },
        { label: 'رقم الفاتورة', key: 'invoice', width: 18 },
      ],
      'المصروفات',
      { title: 'تقرير المصروفات', subtitle: 'شركة المقاولات العامة - نظام إدارة المصروفات' }
    );

    return workbook;
  }

  static parseExpenseFromRow(row) {
    return {
      employee_name: row['الموظف'] || row.employee,
      category_name: row['النوع'] || row.type,
      amount: parseFloat(String(row['المبلغ'] || row.amount || '0').replace(/[^0-9.]/g, '')),
      project_name: row['المشروع'] || row.project,
      expense_date: row['التاريخ'] || row.date,
      payment_method: row['طريقة الدفع'] || row.payment,
      description: row['الوصف'] || row.description || '',
      invoice_number: row['رقم الفاتورة'] || row.invoice || '',
    };
  }
}

module.exports = ExcelGenerator;
