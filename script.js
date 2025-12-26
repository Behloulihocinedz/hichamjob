// Données stockées dans localStorage
let workRecords = JSON.parse(localStorage.getItem('workRecords')) || [];

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    // Set default date to today
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    document.getElementById('date').value = dateStr;
    document.getElementById('hours').value = '8';
    document.getElementById('rate').value = '300';
    
    const now = new Date();
    const year = now.getFullYear();
    const week = getWeekNumber(now);
    document.getElementById('weekSelect').value = `${year}-W${week.toString().padStart(2, '0')}`;
    document.getElementById('monthSelect').value = `${year}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
    
    renderAllRecords();
    updateStats();
    generateWeeklyReport();
    generateMonthlyReport();
    
    // Gestion des onglets
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            document.getElementById(this.dataset.tab).classList.add('active');
        });
    });
});

// Formulaire d'ajout
document.getElementById('workForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    // Validate inputs
    const dateValue = document.getElementById('date').value;
    const employerValue = document.getElementById('employer').value.trim();
    const hoursValue = parseFloat(document.getElementById('hours').value);
    const rateValue = parseFloat(document.getElementById('rate').value);
    
    if (!dateValue) {
        alert('❌ الرجاء اختيار التاريخ');
        return;
    }
    
    if (!employerValue) {
        alert('❌ الرجاء إدخال اسم صاحب العمل');
        return;
    }
    
    if (isNaN(hoursValue) || hoursValue <= 0) {
        alert('❌ الرجاء إدخال عدد ساعات صحيح');
        return;
    }
    
    if (isNaN(rateValue) || rateValue <= 0) {
        alert('❌ الرجاء إدخال أجر صحيح');
        return;
    }
    
    const record = {
        id: Date.now(),
        date: dateValue,
        employer: employerValue,
        hours: hoursValue,
        rate: rateValue,
        description: document.getElementById('description').value,
        amount: hoursValue * rateValue / 8
    };
    
    workRecords.push(record);
    workRecords.sort((a, b) => new Date(b.date) - new Date(a.date));
    localStorage.setItem('workRecords', JSON.stringify(workRecords));
    
    // Reset form and set date to today
    this.reset();
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    document.getElementById('date').value = dateStr;
    document.getElementById('hours').value = '8';
    document.getElementById('rate').value = '300';
    
    // Show success feedback
    alert('✅ تمت الإضافة بنجاح!');
    
    renderAllRecords();
    updateStats();
    generateWeeklyReport();
    generateMonthlyReport();
});

function renderAllRecords() {
    const tbody = document.getElementById('allRecordsBody');
    
    if (workRecords.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                    <p>لا توجد سجلات في الوقت الحالي</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = workRecords.map(record => `
        <tr>
            <td>${formatDate(record.date)}</td>
            <td>${record.employer || '-'}</td>
            <td>${record.hours}س</td>
            <td>${record.rate.toFixed(2)}€</td>
            <td><strong>${record.amount.toFixed(2)}€</strong></td>
            <td>${record.description || '-'}</td>
            <td>
                <button class="btn btn-danger action-btn" onclick="deleteRecord(${record.id})">حذف</button>
            </td>
        </tr>
    `).join('');
}

function updateStats() {
    const totalHours = workRecords.reduce((sum, r) => sum + r.hours, 0);
    const totalDays = workRecords.length;
    const totalEarnings = workRecords.reduce((sum, r) => sum + r.amount, 0);
    
    document.getElementById('totalHours').textContent = totalHours.toFixed(1);
    document.getElementById('totalDays').textContent = totalDays;
    document.getElementById('totalEarnings').textContent = totalEarnings.toFixed(2) + '€';
}

function deleteRecord(id) {
    if (confirm('هل أنت متأكد من حذف هذا السجل؟')) {
        workRecords = workRecords.filter(r => r.id !== id);
        localStorage.setItem('workRecords', JSON.stringify(workRecords));
        renderAllRecords();
        updateStats();
        generateWeeklyReport();
        generateMonthlyReport();
    }
}

function clearAllData() {
    if (confirm('⚠️ تحذير: هل تريد حقاً حذف جميع البيانات؟ هذا الإجراء لا يمكن التراجع عنه!')) {
        if (confirm('تأكيد أخير: هل أنت متأكد تماماً؟')) {
            workRecords = [];
            localStorage.removeItem('workRecords');
            renderAllRecords();
            updateStats();
            generateWeeklyReport();
            generateMonthlyReport();
            alert('✅ تم حذف جميع البيانات');
        }
    }
}

function generateWeeklyReport() {
    const weekValue = document.getElementById('weekSelect').value;
    if (!weekValue) return;
    
    const [year, week] = weekValue.split('-W');
    const weekRecords = getRecordsForWeek(parseInt(year), parseInt(week));
    
    const container = document.getElementById('weeklyReportContent');
    
    if (weekRecords.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                <p>لا توجد سجلات لهذا الأسبوع</p>
            </div>
        `;
        return;
    }
    
    const totalHours = weekRecords.reduce((sum, r) => sum + r.hours, 0);
    const totalEarnings = weekRecords.reduce((sum, r) => sum + r.amount, 0);
    
    container.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-value">${weekRecords.length}</div>
                <div class="stat-label">أيام</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${totalHours.toFixed(1)}</div>
                <div class="stat-label">ساعات</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${totalEarnings.toFixed(2)}€</div>
                <div class="stat-label">الدخل</div>
            </div>
        </div>
        <div class="scroll-container">
            <table>
                <thead>
                    <tr>
                        <th>التاريخ</th>
                        <th>صاحب العمل</th>
                        <th>الساعات</th>
                        <th>الأجر</th>
                        <th>المبلغ</th>
                        <th>الوصف</th>
                    </tr>
                </thead>
                <tbody>
                    ${weekRecords.map(record => `
                        <tr>
                            <td>${formatDate(record.date)}</td>
                            <td>${record.employer || '-'}</td>
                            <td>${record.hours}س</td>
                            <td>${record.rate.toFixed(2)}€</td>
                            <td><strong>${record.amount.toFixed(2)}€</strong></td>
                            <td>${record.description || '-'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function generateMonthlyReport() {
    const monthValue = document.getElementById('monthSelect').value;
    if (!monthValue) return;
    
    const [year, month] = monthValue.split('-');
    const monthRecords = workRecords.filter(r => {
        const recordDate = new Date(r.date);
        return recordDate.getFullYear() === parseInt(year) && 
               recordDate.getMonth() === parseInt(month) - 1;
    });
    
    const container = document.getElementById('monthlyReportContent');
    
    if (monthRecords.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                <p>لا توجد سجلات لهذا الشهر</p>
            </div>
        `;
        return;
    }
    
    const totalHours = monthRecords.reduce((sum, r) => sum + r.hours, 0);
    const totalEarnings = monthRecords.reduce((sum, r) => sum + r.amount, 0);
    
    container.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-value">${monthRecords.length}</div>
                <div class="stat-label">أيام</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${totalHours.toFixed(1)}</div>
                <div class="stat-label">ساعات</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${totalEarnings.toFixed(2)}€</div>
                <div class="stat-label">الدخل</div>
            </div>
        </div>
        <div class="scroll-container">
            <table>
                <thead>
                    <tr>
                        <th>التاريخ</th>
                        <th>صاحب العمل</th>
                        <th>الساعات</th>
                        <th>الأجر</th>
                        <th>المبلغ</th>
                        <th>الوصف</th>
                    </tr>
                </thead>
                <tbody>
                    ${monthRecords.map(record => `
                        <tr>
                            <td>${formatDate(record.date)}</td>
                            <td>${record.employer || '-'}</td>
                            <td>${record.hours}س</td>
                            <td>${record.rate.toFixed(2)}€</td>
                            <td><strong>${record.amount.toFixed(2)}€</strong></td>
                            <td>${record.description || '-'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function exportToExcel() {
    if (workRecords.length === 0) {
        alert('❌ لا توجد بيانات للتصدير');
        return;
    }
    
    let csv = 'التاريخ,صاحب العمل,الساعات,الأجر اليومي,المبلغ,الوصف\n';
    workRecords.forEach(record => {
        const employer = record.employer ? record.employer.replace(/"/g, '""') : '';
        const description = record.description ? record.description.replace(/"/g, '""') : '';
        csv += `${record.date},"${employer}",${record.hours},${record.rate},${record.amount.toFixed(2)},"${description}"\n`;
    });
    
    // Add BOM for Excel UTF-8 support
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `hicham-job-tracker-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    alert('✅ تم التصدير بنجاح!');
}

function exportToPDF(type) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    let title, records, subtitle;
    
    if (type === 'all') {
        title = 'HICHAM JOB-TRACKER - جميع السجلات';
        records = workRecords;
        subtitle = `تصدير بتاريخ ${formatDate(new Date().toISOString().split('T')[0])}`;
    } else if (type === 'weekly') {
        const weekValue = document.getElementById('weekSelect').value;
        const [year, week] = weekValue.split('-W');
        records = getRecordsForWeek(parseInt(year), parseInt(week));
        title = 'HICHAM JOB-TRACKER - التقرير الأسبوعي';
        subtitle = `الأسبوع ${week}، ${year}`;
    } else if (type === 'monthly') {
        const monthValue = document.getElementById('monthSelect').value;
        const [year, month] = monthValue.split('-');
        records = workRecords.filter(r => {
            const recordDate = new Date(r.date);
            return recordDate.getFullYear() === parseInt(year) && 
                   recordDate.getMonth() === parseInt(month) - 1;
        });
        const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 
                            'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
        title = 'HICHAM JOB-TRACKER - التقرير الشهري';
        subtitle = `${monthNames[parseInt(month) - 1]} ${year}`;
    }
    
    if (records.length === 0) {
        alert('❌ لا توجد بيانات للتصدير في هذه الفترة');
        return;
    }
    
    // Titre
    doc.setFontSize(18);
    doc.setTextColor(14, 165, 233);
    doc.text(title, 15, 20);
    
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(subtitle, 15, 28);
    
    // Statistiques
    const totalHours = records.reduce((sum, r) => sum + r.hours, 0);
    const totalEarnings = records.reduce((sum, r) => sum + r.amount, 0);
    
    doc.setFontSize(10);
    doc.setTextColor(0);
    doc.text(`أيام العمل: ${records.length}`, 15, 38);
    doc.text(`إجمالي الساعات: ${totalHours.toFixed(1)}س`, 15, 44);
    doc.text(`الدخل الإجمالي: ${totalEarnings.toFixed(2)}€`, 15, 50);
    
    // Tableau
    const tableData = records.map(record => [
        formatDate(record.date),
        record.employer || '-',
        `${record.hours}س`,
        `${record.rate.toFixed(2)}€`,
        `${record.amount.toFixed(2)}€`,
        record.description || '-'
    ]);
    
    doc.autoTable({
        startY: 60,
        head: [['التاريخ', 'صاحب العمل', 'الساعات', 'الأجر', 'المبلغ', 'الوصف']],
        body: tableData,
        theme: 'grid',
        headStyles: {
            fillColor: [14, 165, 233],
            fontSize: 10,
            fontStyle: 'bold'
        },
        styles: {
            fontSize: 9,
            cellPadding: 3,
            halign: 'right'
        },
        columnStyles: {
            5: { cellWidth: 50 }
        }
    });
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(
            `صفحة ${i} من ${pageCount}`,
            doc.internal.pageSize.width / 2,
            doc.internal.pageSize.height - 10,
            { align: 'center' }
        );
    }
    
    doc.save(`hicham-job-tracker-${type}-${new Date().toISOString().split('T')[0]}.pdf`);
    alert('✅ تم التصدير بنجاح!');
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('ar-DZ', options);
}

function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

function getRecordsForWeek(year, week) {
    return workRecords.filter(record => {
        const recordDate = new Date(record.date);
        const recordYear = recordDate.getFullYear();
        const recordWeek = getWeekNumber(recordDate);
        return recordYear === year && recordWeek === week;
    });
}
