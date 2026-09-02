// ============================================
// ADMIN RESULTS MANAGEMENT FUNCTIONS - UPDATED
// ============================================
// These functions are for the school-results.html page
// Updated with Nursery 1/2 and Kindergarten 1/2 structure
// ============================================

let allResults = [];
let filteredResults = [];
let currentAcademicYears = [];

// Class levels, promotion flow and class helpers now come from js/school-data.js

// Escape user/Firestore text before inserting it into HTML (XSS hardening)
function h(value) {
    return AppUtils.sanitizeInput(value);
}

// Deep-escape the free-text fields of a result before report-card rendering
function escapeResultForDisplay(result) {
    if (!result) return result;
    const safe = { ...result };
    ['studentName', 'teacherRemarks', 'headTeacherRemarks', 'conduct', 'attitude', 'interest', 'attendance', 'totalDays']
        .forEach(field => {
            if (typeof safe[field] === 'string') safe[field] = AppUtils.sanitizeInput(safe[field]);
        });
    if (Array.isArray(safe.subjects)) {
        safe.subjects = safe.subjects.map(subject => {
            const copy = { ...subject };
            if (typeof copy.name === 'string') copy.name = AppUtils.sanitizeInput(copy.name);
            if (typeof copy.remarks === 'string') copy.remarks = AppUtils.sanitizeInput(copy.remarks);
            return copy;
        });
    }
    return safe;
}

// Initialize school results page
async function initializeSchoolResultsPage() {
    console.log('Initializing school results page...');
    
    try {
        // Show loading
        document.getElementById('loading').style.display = 'block';
        
        // Populate academic years dropdown
        await populateAcademicYears();
        
        // Load all results
        await loadSchoolResults();
        
        // Hide loading
        document.getElementById('loading').style.display = 'none';
        
        showMessage('School results loaded successfully!', 'success');
        
    } catch (error) {
        console.error('Error initializing school results:', error);
        showMessage('Error loading results: ' + error.message, 'error');
        document.getElementById('loading').style.display = 'none';
    }
}

// Populate academic years dropdown
async function populateAcademicYears() {
    try {
        const yearSelect = document.getElementById('filterYear');
        
        // Get current year
        const currentYear = new Date().getFullYear();
        
        // Generate last 5 years
        for (let i = 0; i < 5; i++) {
            const year = currentYear - i;
            const academicYear = `${year}-${year + 1}`;
            
            const option = document.createElement('option');
            option.value = academicYear;
            option.textContent = academicYear;
            yearSelect.appendChild(option);
        }
        
    } catch (error) {
        console.error('Error populating years:', error);
    }
}

// Load all school results
async function loadSchoolResults() {
    try {
        document.getElementById('schoolResultsTable').innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Loading results...
                </td>
            </tr>
        `;
        
        // Get filters
        const classFilter = document.getElementById('filterClass').value;
        const yearFilter = document.getElementById('filterYear').value;
        const termFilter = document.getElementById('filterTerm').value;
        const searchQuery = document.getElementById('searchStudent').value.toLowerCase();
        
        // Build query
        let query = db.collection('results');
        
        // Apply filters
        if (classFilter && classFilter !== 'all') {
            query = query.where('studentClass', '==', classFilter);
        }
        
        if (yearFilter && yearFilter !== 'all') {
            query = query.where('academicYear', '==', yearFilter);
        }
        
        if (termFilter && termFilter !== 'all') {
            query = query.where('term', '==', termFilter);
        }
        
        const snapshot = await query.orderBy('createdAt', 'desc').get();
        
        allResults = [];
        const studentsMap = new Map(); // Store by student ID
        
        snapshot.forEach(doc => {
            const result = {
                id: doc.id,
                ...doc.data()
            };
            
            // Group by student
            const studentId = result.studentId;
            if (!studentsMap.has(studentId)) {
                studentsMap.set(studentId, {
                    studentId: studentId,
                    studentName: result.studentName,
                    studentClass: result.studentClass,
                    results: []
                });
            }
            
            studentsMap.get(studentId).results.push(result);
        });
        
        // Convert to array and apply search filter
        filteredResults = Array.from(studentsMap.values());
        
        if (searchQuery) {
            filteredResults = filteredResults.filter(student => 
                student.studentName.toLowerCase().includes(searchQuery)
            );
        }
        
        // Update statistics
        updateResultsStatistics();
        
        // Render results table
        renderSchoolResultsTable();
        
        // Update class results grid
        updateClassResultsGrid();
        
    } catch (error) {
        console.error('Error loading school results:', error);
        document.getElementById('schoolResultsTable').innerHTML = `
            <tr>
                <td colspan="7" class="text-center error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Error loading results. Please try again.</p>
                </td>
            </tr>
        `;
        showMessage('Error loading results: ' + error.message, 'error');
    }
}

// Update results statistics
function updateResultsStatistics() {
    // Calculate total results
    let totalResults = 0;
    let totalScore = 0;
    let scoreCount = 0;
    const classesSet = new Set();
    let latestTerm = '-';
    
    filteredResults.forEach(student => {
        student.results.forEach(result => {
            totalResults++;
            
            // Calculate average score if available
            if (result.subjects && result.subjects.length > 0) {
                const subjectTotal = result.subjects.reduce((sum, subject) => {
                    return sum + (subject.totalScore || 0);
                }, 0);
                
                const averageScore = subjectTotal / result.subjects.length;
                totalScore += averageScore;
                scoreCount++;
            }
            
            // Track classes
            classesSet.add(result.studentClass);
            
            // Track latest term
            if (result.createdAt) {
                latestTerm = result.term || '-';
            }
        });
    });
    
    // Update UI
    document.getElementById('totalResults').textContent = totalResults;
    document.getElementById('resultsShowing').textContent = filteredResults.length;
    
    const avgScore = scoreCount > 0 ? Math.round(totalScore / scoreCount) : 0;
    document.getElementById('avgScore').textContent = avgScore + '%';
    
    document.getElementById('classesWithResults').textContent = classesSet.size;
    document.getElementById('latestTerm').textContent = latestTerm;
}

// Render school results table
function renderSchoolResultsTable() {
    const tableBody = document.getElementById('schoolResultsTable');
    
    if (filteredResults.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    <i class="fas fa-user-graduate"></i>
                    <p>No results found for the selected filters.</p>
                </td>
            </tr>
        `;
        return;
    }
    
    let tableHTML = '';
    
    filteredResults.forEach(student => {
        // Group results by term
        const term1Results = student.results.filter(r => r.term === 'Term 1');
        const term2Results = student.results.filter(r => r.term === 'Term 2');
        const term3Results = student.results.filter(r => r.term === 'Term 3');
        
        // Get latest academic year
        const latestResult = student.results[0];
        
        tableHTML += `
            <tr>
                <td><strong>${h(student.studentName)}</strong></td>
                <td><span class="badge">${h(getClassDisplayName(student.studentClass))}</span></td>
                <td>${latestResult ? latestResult.academicYear : '-'}</td>
                <td>
                    ${term1Results.length > 0 ? 
                        `<span class="badge success" onclick="viewStudentResult('${student.studentId}', 'Term 1')">
                            <i class="fas fa-eye"></i> View (${term1Results.length})
                        </span>` : 
                        '<span class="badge danger">No Results</span>'}
                </td>
                <td>
                    ${term2Results.length > 0 ? 
                        `<span class="badge success" onclick="viewStudentResult('${student.studentId}', 'Term 2')">
                            <i class="fas fa-eye"></i> View (${term2Results.length})
                        </span>` : 
                        '<span class="badge danger">No Results</span>'}
                </td>
                <td>
                    ${term3Results.length > 0 ? 
                        `<span class="badge success" onclick="viewStudentResult('${student.studentId}', 'Term 3')">
                            <i class="fas fa-eye"></i> View (${term3Results.length})
                        </span>` : 
                        '<span class="badge danger">No Results</span>'}
                </td>
                <td>
                    <button class="btn-outline btn-sm" onclick="viewAllStudentResults('${student.studentId}')">
                        <i class="fas fa-list"></i> All Results
                    </button>
                    <button class="btn-outline btn-sm" onclick="printStudentReportCard('${student.studentId}')">
                        <i class="fas fa-print"></i> Print
                    </button>
                </td>
            </tr>
        `;
    });
    
    tableBody.innerHTML = tableHTML;
}

// Update class results grid
function updateClassResultsGrid() {
    const grid = document.getElementById('classResultsGrid');
    
    // Count results by class
    const classCounts = {};
    filteredResults.forEach(student => {
        const className = student.studentClass;
        classCounts[className] = (classCounts[className] || 0) + student.results.length;
    });
    
    // Create class cards - UPDATED with new class structure
    let gridHTML = '';
    
    // Use the classLevels array for proper order
    classLevels.forEach(classObj => {
        const className = classObj.value;
        if (classCounts[className]) {
            const classDisplayName = getClassDisplayName(className);
            const count = classCounts[className];
            
            gridHTML += `
                <div class="class-result-card">
                    <div class="class-icon">
                        <i class="fas fa-users"></i>
                    </div>
                    <div class="class-info">
                        <h4>${classDisplayName}</h4>
                        <p>${count} result${count !== 1 ? 's' : ''}</p>
                    </div>
                    <button class="btn-outline btn-sm" onclick="filterByClass('${className}')">
                        <i class="fas fa-filter"></i> View
                    </button>
                </div>
            `;
        }
    });
    
    if (gridHTML === '') {
        gridHTML = `
            <div class="text-center" style="grid-column: 1 / -1;">
                <i class="fas fa-chart-bar"></i>
                <p>No results available by class.</p>
            </div>
        `;
    }
    
    grid.innerHTML = gridHTML;
}

// View student result
async function viewStudentResult(studentId, term) {
    try {
        // Find the specific result
        const query = await db.collection('results')
            .where('studentId', '==', studentId)
            .where('term', '==', term)
            .orderBy('createdAt', 'desc')
            .limit(1)
            .get();
        
        if (!query.empty) {
            const resultDoc = query.docs[0];
            const result = {
                id: resultDoc.id,
                ...resultDoc.data()
            };
            
            // Ensure class position for the report card (legacy results)
            await enrichResultWithPositions(result);
            
            // Display report card in modal
            displayReportCard(result);
            
            // Show modal
            document.getElementById('viewReportCardModal').style.display = 'flex';
        } else {
            showMessage('No results found for selected term.', 'info');
        }
        
    } catch (error) {
        console.error('Error viewing student result:', error);
        showMessage('Error loading result: ' + error.message, 'error');
    }
}

// View all student results
async function viewAllStudentResults(studentId) {
    try {
        // Get all results for student
        const query = await db.collection('results')
            .where('studentId', '==', studentId)
            .orderBy('createdAt', 'desc')
            .get();
        
        if (!query.empty) {
            const results = [];
            query.forEach(doc => {
                results.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            // Display all results
            displayAllResults(results);
            
            // Show modal (you might want to create a different modal for this)
            showMessage(`Found ${results.length} results for this student.`, 'info');
        } else {
            showMessage('No results found for this student.', 'info');
        }
        
    } catch (error) {
        console.error('Error viewing all student results:', error);
        showMessage('Error loading results: ' + error.message, 'error');
    }
}

// Filter by class
function filterByClass(className) {
    document.getElementById('filterClass').value = className;
    loadSchoolResults();
}

// Display report card
function displayReportCard(result) {
    const container = document.getElementById('reportCardContent');
    
    // XSS hardening: escape free-text fields before interpolation
    const safeResult = escapeResultForDisplay(result);
    
    // Create report card based on class level - UPDATED with new class structure
    let reportHTML = '';
    
    if (safeResult.studentClass === 'creche') {
        reportHTML = generateCrecheReportCard(safeResult);
    } else if (['nursery1', 'nursery2', 'kg1', 'kg2'].includes(safeResult.studentClass)) {
        reportHTML = generatePreschoolReportCard(safeResult);
    } else if (safeResult.studentClass.startsWith('basic')) {
        reportHTML = generatePrimaryReportCard(safeResult);
    } else if (safeResult.studentClass.startsWith('jhs')) {
        reportHTML = generateJHSReportCard(safeResult);
    } else {
        // Fallback for any other classes
        reportHTML = generatePrimaryReportCard(safeResult);
    }
    
    container.innerHTML = reportHTML;
}

// Format date helper function
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

// Generate Creche report card
function generateCrecheReportCard(result) {
    return `
        <div class="report-card creche-report">
            <div class="report-header">
                <h2>YAW ACADEMY</h2>
                <h3>PRE-SCHOOL (CRÈCHE) TERMINAL REPORT SHEET</h3>
                <div class="report-details">
                    <p><strong>TERM:</strong> ${result.term || '-'}</p>
                    <p><strong>DATE:</strong> ${result.createdAt ? new Date(result.createdAt.seconds * 1000).toLocaleDateString() : '-'}</p>
                </div>
            </div>
            
            <div class="student-info">
                <p><strong>NAME:</strong> ${result.studentName || '-'}</p>
                <p><strong>CLASS:</strong> ${result.studentClass ? getClassDisplayName(result.studentClass) : '-'}</p>
                <p><strong>POSITION IN CLASS:</strong> ${result.positionDisplay || result.positionInClass || 'To be calculated'}</p>
                <p><strong>NEXT TERM BEGINS:</strong> ${result.nextTermBegins ? formatDate(result.nextTermBegins) : 'To be announced'}</p>
            </div>
            
            <div class="conduct-section">
                <p><strong>ATTENDANCE:</strong> ${result.attendance || '-'} OUT OF A TOTAL OF: ${result.totalDays || '-'}</p>
                <p><strong>PROMOTED TO:</strong> ${result.promotedTo ? getClassDisplayName(result.promotedTo) : '-'}</p>
                <p><strong>CONDUCT:</strong> ${result.conduct || '-'}</p>
                <p><strong>ATTITUDE:</strong> ${result.attitude || '-'}</p>
                <p><strong>INTEREST:</strong> ${result.interest || '-'}</p>
                <p><strong>CLASS TEACHER'S REMARKS:</strong> ${result.teacherRemarks || '-'}</p>
                <p><strong>HEAD TEACHER'S REMARKS:</strong> ${result.headTeacherRemarks || '-'}</p>
            </div>
            
            ${result.subjects && result.subjects.length > 0 ? `
                <div class="subjects-table">
                    <h4>Development Assessment</h4>
                    <table>
                        <thead>
                            <tr>
                                <th>CATEGORY / ITEM</th>
                                <th>VG</th>
                                <th>G</th>
                                <th>NH</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${result.subjects.map(subject => `
                                <tr>
                                    <td>${subject.name}</td>
                                    <td>${subject.grade === 'VG' ? '✓' : ''}</td>
                                    <td>${subject.grade === 'G' ? '✓' : ''}</td>
                                    <td>${subject.grade === 'NH' ? '✓' : ''}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            ` : ''}
            
            <!-- Grading System & Next Term Bills for Creche -->
            ${result.bills ? `
                <div class="grading-bills-section">
                    <h4>Grading System & Next Term Bills</h4>
                    <table class="single-combined-table">
                        <thead>
                            <tr>
                                <th class="left-col">REMARKS / GRADING SYSTEM</th>
                                <th class="right-col">BILLS</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="left-col">
                                    <div class="grading-system-vertical">
                                        <div class="grading-item-row">
                                            <span class="grading-range">100% – 80%</span>
                                            <span class="grading-label">High Proficiency</span>
                                        </div>
                                        <div class="grading-item-row">
                                            <span class="grading-range">79% – 70%</span>
                                            <span class="grading-label">Proficiency</span>
                                        </div>
                                        <div class="grading-item-row">
                                            <span class="grading-range">69% – 60%</span>
                                            <span class="grading-label">Approaching Proficiency</span>
                                        </div>
                                        <div class="grading-item-row">
                                            <span class="grading-range">59% – 50%</span>
                                            <span class="grading-label">Approaching Proficiency</span>
                                        </div>
                                        <div class="grading-item-row">
                                            <span class="grading-range">49% – 41%</span>
                                            <span class="grading-label">Emerging</span>
                                        </div>
                                        <div class="grading-item-row">
                                            <span class="grading-range">40% – 0%</span>
                                            <span class="grading-label">Emerging</span>
                                        </div>
                                    </div>
                                </td>
                                <td class="right-col">
                                    <div class="bills-list">
                                        <div class="bills-row">
                                            <span class="bills-item">School Fees</span>
                                            <span class="bills-amount">${result.bills.schoolFees ? 'GH¢ ' + parseFloat(result.bills.schoolFees).toFixed(2) : '-'}</span>
                                        </div>
                                        <div class="bills-row">
                                            <span class="bills-item">Arrears</span>
                                            <span class="bills-amount">${result.bills.arrears ? 'GH¢ ' + parseFloat(result.bills.arrears).toFixed(2) : '-'}</span>
                                        </div>
                                        <div class="bills-row">
                                            <span class="bills-item">Motivational Fees</span>
                                            <span class="bills-amount">${result.bills.motivationalFees ? 'GH¢ ' + parseFloat(result.bills.motivationalFees).toFixed(2) : '-'}</span>
                                        </div>
                                        <div class="bills-row">
                                            <span class="bills-item">Maintenance Fees</span>
                                            <span class="bills-amount">${result.bills.maintenanceFees ? 'GH¢ ' + parseFloat(result.bills.maintenanceFees).toFixed(2) : '-'}</span>
                                        </div>
                                        <div class="bills-row">
                                            <span class="bills-item">First Aid</span>
                                            <span class="bills-amount">${result.bills.firstAid ? 'GH¢ ' + parseFloat(result.bills.firstAid).toFixed(2) : '-'}</span>
                                        </div>
                                        <div class="bills-row total-row">
                                            <span class="bills-item"><strong>TOTAL</strong></span>
                                            <span class="bills-amount"><strong>${result.bills.total ? 'GH¢ ' + parseFloat(result.bills.total).toFixed(2) : '-'}</strong></span>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            ` : ''}
            
            <div class="signatures">
                <p><strong>CLASS TEACHER:</strong> ____________________</p>
                <p><strong>HEADMASTER:</strong> ____________________</p>
            </div>
        </div>
    `;
}

// Generate Primary report card with combined grading & bills table
function generatePrimaryReportCard(result) {
    let subjectsHTML = '';
    let grandTotal = 0;
    
    if (result.subjects && result.subjects.length > 0) {
        subjectsHTML = result.subjects.map(subject => {
            grandTotal += subject.totalScore || 0;
            return `
                <tr>
                    <td>${subject.name}</td>
                    <td class="text-center">${subject.classScore || '-'}</td>
                    <td class="text-center">${subject.examScore || '-'}</td>
                    <td class="text-center"><strong>${subject.totalScore || '-'}</strong></td>
                    <td class="text-center"><strong>${subject.positionDisplay || subject.position || '-'}</strong></td>
                    <td>${subject.remarks || '-'}</td>
                </tr>
            `;
        }).join('');
    }
    
    // Get bills data
    const bills = result.bills || {};
    
    return `
        <div class="report-card primary-report print-compact">
            <div class="report-header">
                <h2>YAW ACADEMY</h2>
                <h3>PRIMARY SCHOOL TERMINAL REPORT SHEET</h3>
                <div class="report-details">
                    <p><strong>TERM:</strong> ${result.term || '-'}</p>
                    <p><strong>YEAR:</strong> ${result.academicYear || '-'}</p>
                    <p><strong>DATE:</strong> ${result.createdAt ? new Date(result.createdAt.seconds * 1000).toLocaleDateString() : '-'}</p>
                </div>
            </div>
            
            <div class="student-info">
                <p><strong>NAME:</strong> ${result.studentName || '-'}</p>
                <p><strong>CLASS:</strong> ${result.studentClass ? getClassDisplayName(result.studentClass) : '-'}</p>
                <p><strong>POSITION IN CLASS:</strong> ${result.positionDisplay || result.positionInClass || 'To be calculated'}</p>
                <p><strong>NEXT TERM BEGINS:</strong> ${result.nextTermBegins ? formatDate(result.nextTermBegins) : 'To be announced'}</p>
            </div>
            
            ${subjectsHTML ? `
                <div class="subjects-section">
                    <table class="subjects-table compact-table">
                        <thead>
                            <tr>
                                <th>SUBJECTS</th>
                                <th>CLASS SCORE<br>50%</th>
                                <th>EXAMS SCORE<br>50%</th>
                                <th>TOTAL SCORE<br>100%</th>
                                <th>POSITION</th>
                                <th>REMARKS</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${subjectsHTML}
                            <tr class="total-row">
                                <td><strong>TOTAL</strong></td>
                                <td colspan="2"></td>
                                <td><strong>${grandTotal.toFixed(1)}</strong></td>
                                <td></td>
                                <td></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            ` : ''}
            
            <!-- SINGLE COMBINED TABLE: Grading System & Bills -->
            <div class="grading-bills-section">
                <h4>Grading System & Next Term Bills</h4>
                <table class="single-combined-table">
                    <thead>
                        <tr>
                            <th class="left-col">REMARKS / GRADING SYSTEM</th>
                            <th class="right-col">BILLS</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td class="left-col">
                                <div class="grading-system-vertical">
                                    <div class="grading-item-row">
                                        <span class="grading-range">100% – 80%</span>
                                        <span class="grading-label">High Proficiency</span>
                                    </div>
                                    <div class="grading-item-row">
                                        <span class="grading-range">79% – 70%</span>
                                        <span class="grading-label">Proficiency</span>
                                    </div>
                                    <div class="grading-item-row">
                                        <span class="grading-range">69% – 60%</span>
                                        <span class="grading-label">Approaching Proficiency</span>
                                    </div>
                                    <div class="grading-item-row">
                                        <span class="grading-range">59% – 50%</span>
                                        <span class="grading-label">Approaching Proficiency</span>
                                    </div>
                                    <div class="grading-item-row">
                                        <span class="grading-range">49% – 41%</span>
                                        <span class="grading-label">Emerging</span>
                                    </div>
                                    <div class="grading-item-row">
                                        <span class="grading-range">40% – 0%</span>
                                        <span class="grading-label">Emerging</span>
                                    </div>
                                </div>
                            </td>
                            <td class="right-col">
                                <div class="bills-list">
                                    <div class="bills-row">
                                        <span class="bills-item">School Fees</span>
                                        <span class="bills-amount">${bills.schoolFees ? 'GH¢ ' + parseFloat(bills.schoolFees).toFixed(2) : '-'}</span>
                                    </div>
                                    <div class="bills-row">
                                        <span class="bills-item">Arrears</span>
                                        <span class="bills-amount">${bills.arrears ? 'GH¢ ' + parseFloat(bills.arrears).toFixed(2) : '-'}</span>
                                    </div>
                                    <div class="bills-row">
                                        <span class="bills-item">Motivational Fees</span>
                                        <span class="bills-amount">${bills.motivationalFees ? 'GH¢ ' + parseFloat(bills.motivationalFees).toFixed(2) : '-'}</span>
                                    </div>
                                    <div class="bills-row">
                                        <span class="bills-item">Maintenance Fees</span>
                                        <span class="bills-amount">${bills.maintenanceFees ? 'GH¢ ' + parseFloat(bills.maintenanceFees).toFixed(2) : '-'}</span>
                                    </div>
                                    <div class="bills-row">
                                        <span class="bills-item">First Aid</span>
                                        <span class="bills-amount">${bills.firstAid ? 'GH¢ ' + parseFloat(bills.firstAid).toFixed(2) : '-'}</span>
                                    </div>
                                    <div class="bills-row total-row">
                                        <span class="bills-item"><strong>TOTAL</strong></span>
                                        <span class="bills-amount"><strong>${bills.total ? 'GH¢ ' + parseFloat(bills.total).toFixed(2) : '-'}</strong></span>
                                    </div>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <div class="conduct-section compact-layout">
                <p><strong>ATTENDANCE:</strong> ${result.attendance || '-'} OUT OF A TOTAL OF: ${result.totalDays || '-'}</p>
                <p><strong>PROMOTED TO:</strong> ${result.promotedTo ? getClassDisplayName(result.promotedTo) : '-'}</p>
                <p><strong>CONDUCT:</strong> ${result.conduct || '-'}</p>
                <p><strong>ATTITUDE:</strong> ${result.attitude || '-'}</p>
                <p><strong>INTEREST:</strong> ${result.interest || '-'}</p>
                <p><strong>CLASS TEACHER'S REMARKS:</strong> ${result.teacherRemarks || '-'}</p>
                <p><strong>HEAD TEACHER'S REMARKS:</strong> ${result.headTeacherRemarks || '-'}</p>
            </div>
            
            <div class="signatures">
                <p><strong>CLASS TEACHER:</strong> ____________________</p>
                <p><strong>HEADMASTER:</strong> ____________________</p>
            </div>
        </div>
    `;
}

// Generate Preschool report card - UPDATED for new class structure
function generatePreschoolReportCard(result) {
    let subjectsHTML = '';
    
    if (result.subjects && result.subjects.length > 0) {
        subjectsHTML = result.subjects.map(subject => `
            <tr>
                <td>${subject.name}</td>
                <td class="text-center">${subject.grade === 'VG' ? '✓' : ''}</td>
                <td class="text-center">${subject.grade === 'G' ? '✓' : ''}</td>
                <td class="text-center">${subject.grade === 'NH' ? '✓' : ''}</td>
            </tr>
        `).join('');
    }
    
    const bills = result.bills || {};
    
    return `
        <div class="report-card preschool-report">
            <div class="report-header">
                <h2>YAW ACADEMY</h2>
                <h3>${['nursery1', 'nursery2'].includes(result.studentClass) ? 'NURSERY' : 'KINDERGARTEN'} TERMINAL REPORT SHEET</h3>
                <div class="report-details">
                    <p><strong>TERM:</strong> ${result.term || '-'}</p>
                    <p><strong>YEAR:</strong> ${result.academicYear || '-'}</p>
                    <p><strong>DATE:</strong> ${result.createdAt ? new Date(result.createdAt.seconds * 1000).toLocaleDateString() : '-'}</p>
                </div>
            </div>
            
            <div class="student-info">
                <p><strong>NAME:</strong> ${result.studentName || '-'}</p>
                <p><strong>CLASS:</strong> ${result.studentClass ? getClassDisplayName(result.studentClass) : '-'}</p>
                <p><strong>NEXT TERM BEGINS:</strong> ${result.nextTermBegins ? formatDate(result.nextTermBegins) : 'To be announced'}</p>
            </div>
            
            ${subjectsHTML ? `
                <div class="subjects-section">
                    <table class="subjects-table preschool-table">
                        <thead>
                            <tr>
                                <th>LEARNING AREAS</th>
                                <th>VERY GOOD (VG)</th>
                                <th>GOOD (G)</th>
                                <th>NEEDS HELP (NH)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${subjectsHTML}
                        </tbody>
                    </table>
                </div>
            ` : ''}
            
            <div class="conduct-section">
                <p><strong>ATTENDANCE:</strong> ${result.attendance || '-'} OUT OF A TOTAL OF: ${result.totalDays || '-'}</p>
                <p><strong>PROMOTED TO:</strong> ${result.promotedTo ? getClassDisplayName(result.promotedTo) : '-'}</p>
                <p><strong>CONDUCT:</strong> ${result.conduct || '-'}</p>
                <p><strong>ATTITUDE:</strong> ${result.attitude || '-'}</p>
                <p><strong>INTEREST:</strong> ${result.interest || '-'}</p>
                <p><strong>CLASS TEACHER'S REMARKS:</strong> ${result.teacherRemarks || '-'}</p>
                <p><strong>HEAD TEACHER'S REMARKS:</strong> ${result.headTeacherRemarks || '-'}</p>
            </div>
            
            ${bills.total ? `
                <div class="bills-section">
                    <h4>Next Term Bills</h4>
                    <div class="bills-list">
                        <div class="bills-row">
                            <span class="bills-item">School Fees:</span>
                            <span class="bills-amount">${bills.schoolFees ? 'GH¢ ' + parseFloat(bills.schoolFees).toFixed(2) : '-'}</span>
                        </div>
                        <div class="bills-row total-row">
                            <span class="bills-item"><strong>TOTAL:</strong></span>
                            <span class="bills-amount"><strong>${bills.total ? 'GH¢ ' + parseFloat(bills.total).toFixed(2) : '-'}</strong></span>
                        </div>
                    </div>
                </div>
            ` : ''}
            
            <div class="signatures">
                <p><strong>CLASS TEACHER:</strong> ____________________</p>
                <p><strong>HEADMASTER:</strong> ____________________</p>
            </div>
        </div>
    `;
}

// Generate JHS report card (similar to Primary but different subjects)
function generateJHSReportCard(result) {
    // Similar to primary but with JHS-specific subjects
    return generatePrimaryReportCard(result); // Using same format for now
}

// Display all results
function displayAllResults(results) {
    // This would show a summary of all results
    // For simplicity, we'll just show a message
    showMessage(`Showing all ${results.length} results for student.`, 'info');
}

// Print report card
function printReportCard() {
    const printContent = document.getElementById('reportCardContent').innerHTML;
    const originalContent = document.body.innerHTML;
    
    document.body.innerHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Print Report Card</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .report-card { border: 1px solid #000; padding: 20px; }
                table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                th, td { border: 1px solid #000; padding: 8px; text-align: left; }
                .report-header { text-align: center; margin-bottom: 30px; }
                .signatures { margin-top: 50px; display: flex; justify-content: space-between; }
            </style>
        </head>
        <body>
            ${printContent}
        </body>
        </html>
    `;
    
    window.print();
    document.body.innerHTML = originalContent;
    location.reload();
}

// Print student report card
async function printStudentReportCard(studentId) {
    try {
        // Get latest result for student
        const query = await db.collection('results')
            .where('studentId', '==', studentId)
            .orderBy('createdAt', 'desc')
            .limit(1)
            .get();
        
        if (!query.empty) {
            const resultDoc = query.docs[0];
            const result = {
                id: resultDoc.id,
                ...resultDoc.data()
            };
            
            // Ensure class position for the report card (legacy results)
            await enrichResultWithPositions(result);
            
            // Display and print
            displayReportCard(result);
            setTimeout(() => {
                printReportCard();
            }, 500);
        } else {
            showMessage('No results found for this student.', 'info');
        }
        
    } catch (error) {
        console.error('Error printing report card:', error);
        showMessage('Error printing: ' + error.message, 'error');
    }
}

// Print all report cards
function printAllReportCards() {
    showMessage('This feature will print report cards for all filtered students.', 'info');
    // Implementation would iterate through filteredResults and print each
}

// Export results to CSV (opens directly in Excel)
function exportResultsToExcel() {
    if (!filteredResults || filteredResults.length === 0) {
        showMessage('No results to export. Adjust the filters first.', 'info');
        return;
    }
    
    const buildCSVRow = (cells) => cells
        .map(cell => '"' + String(cell === undefined || cell === null ? '' : cell).replace(/"/g, '""') + '"')
        .join(',');
    
    const rows = [buildCSVRow(['Student Name', 'Class', 'Term', 'Academic Year', 'Average Score', 'Position'])];
    
    filteredResults.forEach(student => {
        (student.results || []).forEach(result => {
            let avgScore = 0;
            if (result.subjects && result.subjects.length > 0) {
                const total = result.subjects.reduce((sum, subject) => sum + (Number(subject.totalScore) || 0), 0);
                avgScore = Number((total / result.subjects.length).toFixed(1));
            }
            rows.push(buildCSVRow([
                student.studentName || 'N/A',
                getClassDisplayName(student.studentClass),
                result.term || 'N/A',
                result.academicYear || 'N/A',
                avgScore,
                result.positionDisplay || result.positionInClass || 'N/A'
            ]));
        });
    });
    
    const csvContent = '\uFEFF' + rows.join('\r\n'); // BOM so Excel opens UTF-8 correctly
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `yaw-academy-results-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showMessage(`Exported ${rows.length - 1} result row(s) to CSV.`, 'success');
}

// Close modal
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Download report card as PDF
function downloadReportCardPDF() {
    showMessage('PDF download feature coming soon.', 'info');
}

// Export functions for use in HTML
window.loadSchoolResults = loadSchoolResults;
window.filterByClass = filterByClass;
window.viewStudentResult = viewStudentResult;
window.viewAllStudentResults = viewAllStudentResults;
window.printStudentReportCard = printStudentReportCard;
window.printReportCard = printReportCard;
window.printAllReportCards = printAllReportCards;
window.exportResultsToExcel = exportResultsToExcel;
window.closeModal = closeModal;
window.downloadReportCardPDF = downloadReportCardPDF;