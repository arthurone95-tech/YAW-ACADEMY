// ============================================
// STUDENT RESULTS VIEW FUNCTIONS - UPDATED
// ============================================
// These functions are for the view-results.html page
// Updated with Nursery 1/2 and Kindergarten 1/2 structure
// ============================================

let studentUser = null;
let studentAllResults = [];
let studentFilteredResults = [];
let performanceChart = null;

// NEW: Class levels structure (same as other files)
const classLevels = [
    { value: 'creche', label: 'Crèche' },
    { value: 'nursery1', label: 'Nursery 1' },
    { value: 'nursery2', label: 'Nursery 2' },
    { value: 'kg1', label: 'Kindergarten 1' },
    { value: 'kg2', label: 'Kindergarten 2' },
    { value: 'basic1', label: 'Basic 1' },
    { value: 'basic2', label: 'Basic 2' },
    { value: 'basic3', label: 'Basic 3' },
    { value: 'basic4', label: 'Basic 4' },
    { value: 'basic5', label: 'Basic 5' },
    { value: 'basic6', label: 'Basic 6' },
    { value: 'jhs1', label: 'JHS 1' },
    { value: 'jhs2', label: 'JHS 2' },
    { value: 'jhs3', label: 'JHS 3' }
];

// NEW: Get display name for class
function getClassDisplayName(classValue) {
    const classObj = classLevels.find(c => c.value === classValue);
    return classObj ? classObj.label : classValue.toUpperCase();
}

// NEW: Check if class is early years
function isEarlyYearsClass(className) {
    return ['nursery1', 'nursery2', 'kg1', 'kg2'].includes(className);
}

// NEW: Check if class is Creche
function isCrecheClass(className) {
    return className === 'creche';
}

// NEW: Check if class is Primary
function isPrimaryClass(className) {
    return className.startsWith('basic');
}

// NEW: Check if class is JHS
function isJHSClass(className) {
    return className.startsWith('jhs');
}

// Initialize view results page
async function initializeViewResultsPage() {
    console.log('Initializing view results page...');
    
    try {
        // Show loading
        document.getElementById('loading').style.display = 'block';
        
        // Get current student
        studentUser = auth.currentUser;
        if (!studentUser) {
            window.location.href = 'login.html';
            return;
        }
        
        // Get student data
        const studentDoc = await db.collection('students').doc(studentUser.uid).get();
        if (studentDoc.exists) {
            const studentData = studentDoc.data();
            
            // Update student info in header if needed
            const fullName = `${studentData.firstName || ''} ${studentData.lastName || ''}`.trim();
            if (document.getElementById('studentName')) {
                document.getElementById('studentName').textContent = fullName;
            }
            if (document.getElementById('studentClass')) {
                const className = getClassDisplayName(studentData.class);
                document.getElementById('studentClass').textContent = `Class: ${className || 'Not Assigned'}`;
            }
        }
        
        // Populate academic years
        await populateStudentAcademicYears();
        
        // Load student results
        await loadMyResults();
        
        // Initialize performance chart
        initializePerformanceChart();
        
        // Hide loading
        document.getElementById('loading').style.display = 'none';
        
        showMessage('Your results loaded successfully!', 'success');
        
    } catch (error) {
        console.error('Error initializing view results:', error);
        showMessage('Error loading your results: ' + error.message, 'error');
        document.getElementById('loading').style.display = 'none';
    }
}

// Populate academic years dropdown for student
async function populateStudentAcademicYears() {
    const yearSelect = document.getElementById('filterYear');
    yearSelect.innerHTML = '<option value="all">All Years</option>';
    
    // Get results to determine available years
    const snapshot = await db.collection('results')
        .where('studentId', '==', studentUser.uid)
        .get();
    
    const yearsSet = new Set();
    snapshot.forEach(doc => {
        const result = doc.data();
        if (result.academicYear) {
            yearsSet.add(result.academicYear);
        }
    });
    
    // Convert to array and sort descending
    const years = Array.from(yearsSet).sort((a, b) => {
        const yearA = parseInt(a.split('-')[0]);
        const yearB = parseInt(b.split('-')[0]);
        return yearB - yearA;
    });
    
    years.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearSelect.appendChild(option);
    });
}

// Load student's results
async function loadMyResults() {
    try {
        document.getElementById('resultsList').innerHTML = `
            <div class="text-center">
                <i class="fas fa-spinner fa-spin"></i> Loading your results...
            </div>
        `;
        
        // Get filters
        const yearFilter = document.getElementById('filterYear').value;
        const termFilter = document.getElementById('filterTerm').value;
        const sortBy = document.getElementById('sortBy').value;
        
        // Build query
        let query = db.collection('results')
            .where('studentId', '==', studentUser.uid);
        
        // Apply filters
        if (yearFilter && yearFilter !== 'all') {
            query = query.where('academicYear', '==', yearFilter);
        }
        
        if (termFilter && termFilter !== 'all') {
            query = query.where('term', '==', termFilter);
        }
        
        const snapshot = await query.get();
        
        studentAllResults = [];
        snapshot.forEach(doc => {
            studentAllResults.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        // Sort results
        studentFilteredResults = sortResults(studentAllResults, sortBy);
        
        // Update statistics
        updateStudentResultsStatistics();
        
        // Render results list
        renderStudentResultsList();
        
        // Update performance chart
        updatePerformanceChart();
        
    } catch (error) {
        console.error('Error loading student results:', error);
        document.getElementById('resultsList').innerHTML = `
            <div class="text-center error">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Error loading your results. Please try again.</p>
                <button class="btn-outline" onclick="clearFilters()">
                    <i class="fas fa-filter"></i> Clear Filters
                </button>
            </div>
        `;
        showMessage('Error loading results: ' + error.message, 'error');
    }
}

// Sort results
function sortResults(results, sortBy) {
    const sortedResults = [...results];
    
    switch (sortBy) {
        case 'date':
            sortedResults.sort((a, b) => {
                const dateA = a.createdAt?.seconds || 0;
                const dateB = b.createdAt?.seconds || 0;
                return dateB - dateA; // Most recent first
            });
            break;
            
        case 'term':
            sortedResults.sort((a, b) => {
                // Sort by year, then term
                const yearA = parseInt(a.academicYear?.split('-')[0]) || 0;
                const yearB = parseInt(b.academicYear?.split('-')[0]) || 0;
                
                if (yearB !== yearA) return yearB - yearA;
                
                const termOrder = { 'Term 1': 1, 'Term 2': 2, 'Term 3': 3 };
                return termOrder[b.term] - termOrder[a.term];
            });
            break;
            
        case 'score':
            sortedResults.sort((a, b) => {
                const scoreA = calculateAverageScore(a) || 0;
                const scoreB = calculateAverageScore(b) || 0;
                return scoreB - scoreA; // Highest score first
            });
            break;
    }
    
    return sortedResults;
}

// Calculate average score for a result
function calculateAverageScore(result) {
    if (!result.subjects || result.subjects.length === 0) return 0;
    
    const total = result.subjects.reduce((sum, subject) => {
        return sum + (subject.totalScore || 0);
    }, 0);
    
    return total / result.subjects.length;
}

// Update student results statistics
function updateStudentResultsStatistics() {
    // Calculate statistics
    let totalReports = studentFilteredResults.length;
    let totalScore = 0;
    let scoreCount = 0;
    let bestSubject = { name: '-', score: 0 };
    let latestTerm = '-';
    
    const subjectScores = {};
    
    studentFilteredResults.forEach(result => {
        // Calculate average score
        const avgScore = calculateAverageScore(result);
        if (avgScore > 0) {
            totalScore += avgScore;
            scoreCount++;
        }
        
        // Track best subject
        if (result.subjects) {
            result.subjects.forEach(subject => {
                if (subject.totalScore) {
                    if (!subjectScores[subject.name]) {
                        subjectScores[subject.name] = {
                            total: 0,
                            count: 0
                        };
                    }
                    subjectScores[subject.name].total += subject.totalScore;
                    subjectScores[subject.name].count++;
                }
            });
        }
        
        // Track latest term
        if (!latestTerm && result.term && result.academicYear) {
            latestTerm = `${result.term} ${result.academicYear}`;
        }
    });
    
    // Find best subject (highest average)
    Object.keys(subjectScores).forEach(subjectName => {
        const avg = subjectScores[subjectName].total / subjectScores[subjectName].count;
        if (avg > bestSubject.score) {
            bestSubject = { name: subjectName, score: avg };
        }
    });
    
    // Update UI
    document.getElementById('totalReports').textContent = totalReports;
    document.getElementById('resultsCount').textContent = totalReports;
    
    const averageScore = scoreCount > 0 ? Math.round(totalScore / scoreCount) : 0;
    document.getElementById('averageScore').textContent = averageScore + '%';
    
    document.getElementById('bestSubject').textContent = bestSubject.name.split(' ')[0]; // First word only
    document.getElementById('latestTerm').textContent = latestTerm;
}

// Render student results list
function renderStudentResultsList() {
    const container = document.getElementById('resultsList');
    
    if (studentFilteredResults.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <i class="fas fa-file-alt"></i>
                <h3>No Results Found</h3>
                <p>You don't have any results for the selected filters.</p>
                <button class="btn-outline" onclick="clearFilters()">
                    <i class="fas fa-filter"></i> Clear Filters
                </button>
            </div>
        `;
        return;
    }
    
    let resultsHTML = '';
    
    studentFilteredResults.forEach((result, index) => {
        const avgScore = calculateAverageScore(result);
        const date = result.createdAt ? 
            new Date(result.createdAt.seconds * 1000).toLocaleDateString() : 'Date N/A';
        
        // Determine performance color
        let performanceClass = 'performance-average';
        if (avgScore >= 80) performanceClass = 'performance-excellent';
        else if (avgScore >= 70) performanceClass = 'performance-good';
        else if (avgScore < 50) performanceClass = 'performance-needs-improvement';
        
        resultsHTML += `
            <div class="result-card">
                <div class="result-header">
                    <div class="result-title">
                        <h4>${result.term} Results - ${result.academicYear}</h4>
                        <span class="result-class">${getClassDisplayName(result.studentClass)}</span>
                    </div>
                    <div class="result-date">
                        <i class="fas fa-calendar"></i> ${date}
                    </div>
                </div>
                
                <div class="result-body">
                    <div class="result-stats">
                        <div class="stat-item">
                            <i class="fas fa-chart-line"></i>
                            <div>
                                <span class="stat-label">Average Score</span>
                                <span class="stat-value ${performanceClass}">${avgScore.toFixed(1)}%</span>
                            </div>
                        </div>
                        
                        <div class="stat-item">
                            <i class="fas fa-book"></i>
                            <div>
                                <span class="stat-label">Subjects</span>
                                <span class="stat-value">${result.subjects ? result.subjects.length : 0}</span>
                            </div>
                        </div>
                        
                        <div class="stat-item">
                            <i class="fas fa-user-check"></i>
                            <div>
                                <span class="stat-label">Conduct</span>
                                <span class="stat-value">${result.conduct || 'N/A'}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="result-subjects-preview">
                        <strong>Top Subjects:</strong>
                        ${getTopSubjectsPreview(result.subjects)}
                    </div>
                </div>
                
                <div class="result-footer">
                    <button class="btn-outline btn-sm" onclick="viewResultDetails('${result.id}')">
                        <i class="fas fa-eye"></i> View Full Report
                    </button>
                    <button class="btn-primary btn-sm" onclick="printResult('${result.id}')">
                        <i class="fas fa-print"></i> Print
                    </button>
                    <button class="btn-success btn-sm" onclick="downloadResult('${result.id}')">
                        <i class="fas fa-download"></i> Download
                    </button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = resultsHTML;
}

// Get top subjects preview
function getTopSubjectsPreview(subjects) {
    if (!subjects || subjects.length === 0) return 'No subjects available';
    
    // Sort by score (descending) and take top 3
    const sortedSubjects = [...subjects]
        .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0))
        .slice(0, 3);
    
    return sortedSubjects.map(subject => 
        `${subject.name.split(' ')[0]}: ${subject.totalScore || 0}%`
    ).join(', ');
}

// Initialize performance chart
function initializePerformanceChart() {
    const ctx = document.getElementById('performanceChart').getContext('2d');
    
    performanceChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Average Score (%)',
                data: [],
                borderColor: '#4CAF50',
                backgroundColor: 'rgba(76, 175, 80, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    title: {
                        display: true,
                        text: 'Score (%)'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Term'
                    }
                }
            }
        }
    });
}

// Update performance chart
function updatePerformanceChart() {
    if (!performanceChart) return;
    
    // Group results by term and calculate average
    const termAverages = {};
    
    studentAllResults.forEach(result => {
        const termKey = `${result.term} ${result.academicYear}`;
        const avgScore = calculateAverageScore(result);
        
        if (!termAverages[termKey]) {
            termAverages[termKey] = {
                total: 0,
                count: 0
            };
        }
        
        termAverages[termKey].total += avgScore;
        termAverages[termKey].count++;
    });
    
    // Convert to arrays for chart
    const labels = [];
    const data = [];
    
    // Sort terms chronologically
    const sortedTerms = Object.keys(termAverages).sort((a, b) => {
        // Extract year and term number for sorting
        const [termA, yearA] = a.split(' ');
        const [termB, yearB] = b.split(' ');
        
        const yearNumA = parseInt(yearA?.split('-')[0]) || 0;
        const yearNumB = parseInt(yearB?.split('-')[0]) || 0;
        
        if (yearNumB !== yearNumA) return yearNumA - yearNumB;
        
        const termOrder = { 'Term 1': 1, 'Term 2': 2, 'Term 3': 3 };
        return termOrder[termA] - termOrder[termB];
    });
    
    sortedTerms.forEach(termKey => {
        const average = termAverages[termKey].total / termAverages[termKey].count;
        labels.push(termKey);
        data.push(average.toFixed(1));
    });
    
    // Update chart
    performanceChart.data.labels = labels;
    performanceChart.data.datasets[0].data = data;
    performanceChart.update();
}

// View result details
async function viewResultDetails(resultId) {
    try {
        const resultDoc = await db.collection('results').doc(resultId).get();
        if (resultDoc.exists) {
            const result = {
                id: resultDoc.id,
                ...resultDoc.data()
            };
            
            // Display report card in modal
            displayStudentReportCard(result);
            
            // Show modal
            document.getElementById('reportCardModal').style.display = 'flex';
        }
        
    } catch (error) {
        console.error('Error viewing result details:', error);
        showMessage('Error loading report card: ' + error.message, 'error');
    }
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

// Display student report card - UPDATED with new class structure
function displayStudentReportCard(result) {
    const container = document.getElementById('reportCardView');
    
    // Create report card based on class level - UPDATED
    let reportHTML = '';
    
    if (isCrecheClass(result.studentClass)) {
        reportHTML = generateStudentCrecheReportCard(result);
    } else if (isEarlyYearsClass(result.studentClass)) {
        reportHTML = generateStudentEarlyYearsReportCard(result);
    } else if (isPrimaryClass(result.studentClass)) {
        reportHTML = generateStudentPrimaryReportCard(result);
    } else if (isJHSClass(result.studentClass)) {
        reportHTML = generateStudentJHSReportCard(result);
    } else {
        // Fallback for any other classes
        reportHTML = generateStudentPrimaryReportCard(result);
    }
    
    container.innerHTML = reportHTML;
}

// Generate student Creche report card
function generateStudentCrecheReportCard(result) {
    let subjectsHTML = '';
    if (result.subjects && result.subjects.length > 0) {
        // Get all creche subjects (with headings)
        const allSubjects = getSubjectsForClass('creche');
        let selectableIndex = 0;
        
        allSubjects.forEach((displayName) => {
            if (isHeading(displayName)) {
                // This is a heading - create header row
                subjectsHTML += `
                    <tr>
                        <td style="padding: 15px; border: 2px solid #000; background-color: #f5f5f5; font-size: 16px; font-weight: bold;" colspan="4">
                            ${displayName}
                        </td>
                    </tr>
                `;
            } else {
                // This is a regular assessment item
                // Convert display name to database name for lookup
                const dbName = displayNameToDbName(displayName);
                const subject = result.subjects?.find(s => s.name === dbName);
                const grade = subject?.grade || '';
                
                subjectsHTML += `
                    <tr>
                        <td style="padding: 12px; font-size: 14px;">${displayName}</td>
                        <td style="padding: 12px; text-align: center; font-size: 14px;">${grade === 'VG' ? '✓' : ''}</td>
                        <td style="padding: 12px; text-align: center; font-size: 14px;">${grade === 'G' ? '✓' : ''}</td>
                        <td style="padding: 12px; text-align: center; font-size: 14px;">${grade === 'NH' ? '✓' : ''}</td>
                    </tr>
                `;
                selectableIndex++;
            }
        });
    }
    
    // Get bills data for creche
    const bills = result.bills || {};
    
    return `
        <div class="student-report-card creche-report">
            <div class="report-watermark">
                <div class="watermark-content">
                    <h1>YAW ACADEMY</h1>
                    <p>Official Report Card</p>
                </div>
            </div>
            
            <div class="report-header" style="margin-bottom: 25px;">
                <h2 style="margin-bottom: 10px; font-size: 32px;">YAW ACADEMY</h2>
                <h3 style="margin: 15px 0; padding-bottom: 10px; font-size: 24px; border-bottom: 2px solid #000;">
                    PRE-SCHOOL (CRÈCHE) TERMINAL REPORT SHEET
                </h3>
                <div class="report-meta" style="margin-top: 10px;">
                    <div style="display: flex; justify-content: center; gap: 40px; margin: 10px 0; font-size: 16px;">
                        <span><strong>TERM:</strong> ${result.term || '-'}</span>
                        <span><strong>ACADEMIC YEAR:</strong> ${result.academicYear || '-'}</span>
                        <span><strong>DATE:</strong> ${result.createdAt ? new Date(result.createdAt.seconds * 1000).toLocaleDateString() : '-'}</span>
                    </div>
                </div>
            </div>
            
            <!-- LARGER STUDENT INFO TABLE -->
            <div class="student-info-section" style="margin: 20px 0;">
                <table class="student-info-table" style="width: 100%; border-collapse: collapse; font-size: 15px;">
                    <tr>
                        <td style="padding: 12px; border: 1px solid #000; width: 20%;"><strong>NAME:</strong></td>
                        <td style="padding: 12px; border: 1px solid #000; width: 30%;">${result.studentName || '-'}</td>
                        <td style="padding: 12px; border: 1px solid #000; width: 20%;"><strong>CLASS:</strong></td>
                        <td style="padding: 12px; border: 1px solid #000; width: 30%;">${getClassDisplayName(result.studentClass)}</td>
                    </tr>
                    <tr>
                        <td style="padding: 12px; border: 1px solid #000;"><strong>ACADEMIC YEAR:</strong></td>
                        <td style="padding: 12px; border: 1px solid #000;">${result.academicYear || '-'}</td>
                        <td style="padding: 12px; border: 1px solid #000;"><strong>POSITION IN CLASS:</strong></td>
                        <td style="padding: 12px; border: 1px solid #000;">${result.positionDisplay || result.positionInClass || 'To be calculated'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 12px; border: 1px solid #000;"><strong>NEXT TERM BEGINS:</strong></td>
                        <td style="padding: 12px; border: 1px solid #000;" colspan="3">${result.nextTermBegins ? formatDate(result.nextTermBegins) : 'To be announced'}</td>
                    </tr>
                </table>
            </div>
            
            <!-- LARGER ATTENDANCE SECTION -->
            <div class="attendance-section" style="margin: 20px 0; font-size: 16px;">
                <p style="margin: 8px 0;"><strong>ATTENDANCE:</strong> ${result.attendance || '-'} days out of ${result.totalDays || '-'} total days</p>
                <p style="margin: 8px 0;"><strong>PROMOTED TO:</strong> ${result.promotedTo ? getClassDisplayName(result.promotedTo) : 'Same Class'}</p>
            </div>
            
            <!-- LARGER CONDUCT & BEHAVIOR TABLE -->
            <div class="conduct-section" style="margin: 25px 0;">
                <h4 style="font-size: 20px; margin-bottom: 15px;">Conduct & Behavior</h4>
                <table class="conduct-table" style="width: 100%; border-collapse: collapse; font-size: 16px;">
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000; width: 25%;"><strong>CONDUCT:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000; width: 75%;">${result.conduct || '-'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000;"><strong>ATTITUDE:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000;">${result.attitude || '-'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000;"><strong>INTEREST:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000;">${result.interest || '-'}</td>
                    </tr>
                </table>
            </div>
            
            <!-- LARGER REMARKS SECTION -->
            <div class="remarks-section" style="margin: 25px 0;">
                <h4 style="font-size: 20px; margin-bottom: 15px;">Remarks</h4>
                <div style="margin: 15px 0; padding: 15px; border: 1px solid #ddd; background-color: #f9f9f9; font-size: 16px;">
                    <p style="margin: 10px 0;"><strong>Class Teacher's Remarks:</strong></p>
                    <p style="margin: 10px 0; padding-left: 20px;">${result.teacherRemarks || 'No remarks provided.'}</p>
                </div>
                <div style="margin: 15px 0; padding: 15px; border: 1px solid #ddd; background-color: #f9f9f9; font-size: 16px;">
                    <p style="margin: 10px 0;"><strong>Head Teacher's Remarks:</strong></p>
                    <p style="margin: 10px 0; padding-left: 20px;">${result.headTeacherRemarks || 'No remarks provided.'}</p>
                </div>
            </div>
            
            <!-- NEXT TERM BILLS TABLE - STYLED LIKE CONDUCT TABLE -->
            <div class="bills-section" style="margin: 25px 0;">
                <h4 style="font-size: 20px; margin-bottom: 15px; text-align: center;">Next Term Bills</h4>
                <table style="width: 100%; border-collapse: collapse; font-size: 16px; margin: 0 auto;">
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000; width: 70%;"><strong>School Fees:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000; width: 30%; text-align: right;">
                            ${bills.schoolFees ? 'GH¢ ' + parseFloat(bills.schoolFees).toFixed(2) : '-'}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000;"><strong>Arrears:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000; text-align: right;">
                            ${bills.arrears ? 'GH¢ ' + parseFloat(bills.arrears).toFixed(2) : '-'}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000;"><strong>Motivational Fees:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000; text-align: right;">
                            ${bills.motivationalFees ? 'GH¢ ' + parseFloat(bills.motivationalFees).toFixed(2) : '-'}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000;"><strong>Maintenance Fees:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000; text-align: right;">
                            ${bills.maintenanceFees ? 'GH¢ ' + parseFloat(bills.maintenanceFees).toFixed(2) : '-'}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000;"><strong>First Aid:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000; text-align: right;">
                            ${bills.firstAid ? 'GH¢ ' + parseFloat(bills.firstAid).toFixed(2) : '-'}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000; background-color: #f0f0f0;"><strong>TOTAL:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000; background-color: #f0f0f0; text-align: right; font-weight: bold;">
                            ${bills.total ? 'GH¢ ' + parseFloat(bills.total).toFixed(2) : '-'}
                        </td>
                    </tr>
                </table>
            </div>
            
            <!-- LARGER SIGNATURES SECTION -->
            <div class="signatures-section" style="margin-top: 40px;">
                <table class="signatures-table" style="width: 100%; border: none;">
                    <tr>
                        <td style="border: none; width: 50%; text-align: center; padding-top: 50px;">
                            <strong style="font-size: 18px;">CLASS TEACHER:</strong><br>
                            <div style="margin-top: 20px; border-top: 1px solid #000; width: 80%; margin-left: auto; margin-right: auto; padding-top: 5px;">
                                ____________________
                            </div>
                            <small style="font-size: 14px;">Signature & Stamp</small>
                        </td>
                        <td style="border: none; width: 50%; text-align: center; padding-top: 50px;">
                            <strong style="font-size: 18px;">HEADMASTER:</strong><br>
                            <div style="margin-top: 20px; border-top: 1px solid #000; width: 80%; margin-left: auto; margin-right: auto; padding-top: 5px;">
                                ____________________
                            </div>
                            <small style="font-size: 14px;">Signature & Stamp</small>
                        </td>
                    </tr>
                </table>
            </div>
            
            <!-- PAGE BREAK: Development Assessment goes to SECOND PAGE - ENLARGED -->
            <div style="page-break-before: always; margin-top: 40px;">
                ${subjectsHTML ? `
                    <div class="subjects-section" style="margin: 25px 0;">
                        <h4 style="font-size: 24px; margin-bottom: 20px; text-align: center;">Development Assessment</h4>
                        <table class="subjects-table" style="width: 100%; border-collapse: collapse; font-size: 15px;">
                            <thead>
                                <tr>
                                    <th style="padding: 15px; border: 2px solid #000; background-color: #f5f5f5; font-size: 16px; text-align: left;">CATEGORY / ITEM</th>
                                    <th style="padding: 15px; border: 2px solid #000; background-color: #f5f5f5; font-size: 16px; text-align: center; width: 20%;">VG</th>
                                    <th style="padding: 15px; border: 2px solid #000; background-color: #f5f5f5; font-size: 16px; text-align: center; width: 20%;">G</th>
                                    <th style="padding: 15px; border: 2px solid #000; background-color: #f5f5f5; font-size: 16px; text-align: center; width: 20%;">NH</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${subjectsHTML}
                            </tbody>
                        </table>
                        <div class="grading-key" style="margin-top: 20px; text-align: center; font-size: 16px;">
                            <p><strong>Grading Key:</strong> VG = Very Good, G = Good, NH = Need Help</p>
                        </div>
                    </div>
                ` : ''}
            </div>
            
            <div class="report-footer" style="margin-top: 30px; text-align: center; font-size: 14px;">
                <p><em>This is an official document from YAW ACADEMY. Report ID: ${result.id.substring(0, 8)}</em></p>
            </div>
        </div>
    `;
}

// NEW: Generate student Early Years report card (for Nursery 1/2, KG 1/2)
function generateStudentEarlyYearsReportCard(result) {
    let subjectsHTML = '';
    
    if (result.subjects && result.subjects.length > 0) {
        // Early years use VG/G/NH grading
        subjectsHTML = result.subjects.map(subject => {
            const grade = subject.grade || '';
            return `
                <tr>
                    <td style="padding: 12px; font-size: 14px;">${subject.name}</td>
                    <td style="padding: 12px; text-align: center; font-size: 14px;">${grade === 'VG' ? '✓' : ''}</td>
                    <td style="padding: 12px; text-align: center; font-size: 14px;">${grade === 'G' ? '✓' : ''}</td>
                    <td style="padding: 12px; text-align: center; font-size: 14px;">${grade === 'NH' ? '✓' : ''}</td>
                </tr>
            `;
        }).join('');
    }
    
    const bills = result.bills || {};
    
    // Determine if it's Nursery or Kindergarten
    const isNursery = ['nursery1', 'nursery2'].includes(result.studentClass);
    const className = getClassDisplayName(result.studentClass);
    
    return `
        <div class="student-report-card early-years-report">
            <div class="report-watermark">
                <div class="watermark-content">
                    <h1>YAW ACADEMY</h1>
                    <p>Official Report Card</p>
                </div>
            </div>
            
            <div class="report-header" style="margin-bottom: 25px;">
                <h2 style="margin-bottom: 10px; font-size: 32px;">YAW ACADEMY</h2>
                <h3 style="margin: 15px 0; padding-bottom: 10px; font-size: 24px; border-bottom: 2px solid #000;">
                    ${isNursery ? 'NURSERY' : 'KINDERGARTEN'} TERMINAL REPORT SHEET
                </h3>
                <div class="report-meta" style="margin-top: 10px;">
                    <div style="display: flex; justify-content: center; gap: 40px; margin: 10px 0; font-size: 16px;">
                        <span><strong>TERM:</strong> ${result.term || '-'}</span>
                        <span><strong>ACADEMIC YEAR:</strong> ${result.academicYear || '-'}</span>
                        <span><strong>DATE:</strong> ${result.createdAt ? new Date(result.createdAt.seconds * 1000).toLocaleDateString() : '-'}</span>
                    </div>
                </div>
            </div>
            
            <div class="student-info-section" style="margin: 20px 0;">
                <table class="student-info-table" style="width: 100%; border-collapse: collapse; font-size: 15px;">
                    <tr>
                        <td style="padding: 12px; border: 1px solid #000; width: 20%;"><strong>NAME:</strong></td>
                        <td style="padding: 12px; border: 1px solid #000; width: 30%;">${result.studentName || '-'}</td>
                        <td style="padding: 12px; border: 1px solid #000; width: 20%;"><strong>CLASS:</strong></td>
                        <td style="padding: 12px; border: 1px solid #000; width: 30%;">${className}</td>
                    </tr>
                    <tr>
                        <td style="padding: 12px; border: 1px solid #000;"><strong>ACADEMIC YEAR:</strong></td>
                        <td style="padding: 12px; border: 1px solid #000;">${result.academicYear || '-'}</td>
                        <td style="padding: 12px; border: 1px solid #000;"><strong>NEXT TERM BEGINS:</strong></td>
                        <td style="padding: 12px; border: 1px solid #000;">${result.nextTermBegins ? formatDate(result.nextTermBegins) : 'To be announced'}</td>
                    </tr>
                </table>
            </div>
            
            <!-- LEARNING AREAS TABLE -->
            ${subjectsHTML ? `
                <div class="subjects-section" style="margin: 25px 0;">
                    <h4 style="font-size: 20px; margin-bottom: 15px; text-align: center;">Learning Areas Assessment</h4>
                    <table class="subjects-table" style="width: 100%; border-collapse: collapse; font-size: 15px; margin: 0 auto;">
                        <thead>
                            <tr>
                                <th style="padding: 15px; border: 2px solid #000; background-color: #f5f5f5; font-size: 16px; text-align: left;">LEARNING AREAS</th>
                                <th style="padding: 15px; border: 2px solid #000; background-color: #f5f5f5; font-size: 16px; text-align: center; width: 20%;">VERY GOOD (VG)</th>
                                <th style="padding: 15px; border: 2px solid #000; background-color: #f5f5f5; font-size: 16px; text-align: center; width: 20%;">GOOD (G)</th>
                                <th style="padding: 15px; border: 2px solid #000; background-color: #f5f5f5; font-size: 16px; text-align: center; width: 20%;">NEEDS HELP (NH)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${subjectsHTML}
                        </tbody>
                    </table>
                    <div class="grading-key" style="margin-top: 20px; text-align: center; font-size: 16px;">
                        <p><strong>Grading Key:</strong> VG = Very Good, G = Good, NH = Needs Help</p>
                    </div>
                </div>
            ` : ''}
            
            <!-- CONDUCT SECTION -->
            <div class="conduct-section" style="margin: 25px 0;">
                <h4 style="font-size: 20px; margin-bottom: 15px;">Conduct & Evaluation</h4>
                <div style="margin: 15px 0; padding: 15px; border: 1px solid #ddd; background-color: #f9f9f9; font-size: 16px;">
                    <p style="margin: 8px 0;"><strong>ATTENDANCE:</strong> ${result.attendance || '-'} days out of ${result.totalDays || '-'} total days</p>
                    <p style="margin: 8px 0;"><strong>PROMOTED TO:</strong> ${result.promotedTo ? getClassDisplayName(result.promotedTo) : 'Same Class'}</p>
                </div>
                <table class="conduct-table" style="width: 100%; border-collapse: collapse; font-size: 16px;">
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000; width: 25%;"><strong>CONDUCT:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000; width: 75%;">${result.conduct || '-'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000;"><strong>ATTITUDE:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000;">${result.attitude || '-'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 14px; border: 1px solid #000;"><strong>INTEREST:</strong></td>
                        <td style="padding: 14px; border: 1px solid #000;">${result.interest || '-'}</td>
                    </tr>
                </table>
            </div>
            
            <!-- REMARKS SECTION -->
            <div class="remarks-section" style="margin: 25px 0;">
                <h4 style="font-size: 20px; margin-bottom: 15px;">Teacher Remarks</h4>
                <div style="margin: 15px 0; padding: 15px; border: 1px solid #ddd; background-color: #f9f9f9; font-size: 16px;">
                    <p style="margin: 10px 0;"><strong>Class Teacher's Remarks:</strong></p>
                    <p style="margin: 10px 0; padding-left: 20px;">${result.teacherRemarks || 'No remarks provided.'}</p>
                </div>
                <div style="margin: 15px 0; padding: 15px; border: 1px solid #ddd; background-color: #f9f9f9; font-size: 16px;">
                    <p style="margin: 10px 0;"><strong>Head Teacher's Remarks:</strong></p>
                    <p style="margin: 10px 0; padding-left: 20px;">${result.headTeacherRemarks || 'No remarks provided.'}</p>
                </div>
            </div>
            
            <!-- NEXT TERM BILLS -->
            ${bills.total ? `
                <div class="bills-section" style="margin: 25px 0;">
                    <h4 style="font-size: 20px; margin-bottom: 15px; text-align: center;">Next Term Bills</h4>
                    <table style="width: 100%; border-collapse: collapse; font-size: 16px; margin: 0 auto;">
                        <tr>
                            <td style="padding: 14px; border: 1px solid #000; width: 70%;"><strong>School Fees:</strong></td>
                            <td style="padding: 14px; border: 1px solid #000; width: 30%; text-align: right;">
                                ${bills.schoolFees ? 'GH¢ ' + parseFloat(bills.schoolFees).toFixed(2) : '-'}
                            </td>
                        </tr>
                        <tr>
                            <td style="padding: 14px; border: 1px solid #000; background-color: #f0f0f0;"><strong>TOTAL:</strong></td>
                            <td style="padding: 14px; border: 1px solid #000; background-color: #f0f0f0; text-align: right; font-weight: bold;">
                                ${bills.total ? 'GH¢ ' + parseFloat(bills.total).toFixed(2) : '-'}
                            </td>
                        </tr>
                    </table>
                </div>
            ` : ''}
            
            <!-- SIGNATURES -->
            <div class="signatures-section" style="margin-top: 40px;">
                <table class="signatures-table" style="width: 100%; border: none;">
                    <tr>
                        <td style="border: none; width: 50%; text-align: center; padding-top: 50px;">
                            <strong style="font-size: 18px;">CLASS TEACHER:</strong><br>
                            <div style="margin-top: 20px; border-top: 1px solid #000; width: 80%; margin-left: auto; margin-right: auto; padding-top: 5px;">
                                ____________________
                            </div>
                            <small style="font-size: 14px;">Signature & Stamp</small>
                        </td>
                        <td style="border: none; width: 50%; text-align: center; padding-top: 50px;">
                            <strong style="font-size: 18px;">HEADMASTER:</strong><br>
                            <div style="margin-top: 20px; border-top: 1px solid #000; width: 80%; margin-left: auto; margin-right: auto; padding-top: 5px;">
                                ____________________
                            </div>
                            <small style="font-size: 14px;">Signature & Stamp</small>
                        </td>
                    </tr>
                </table>
            </div>
            
            <div class="report-footer" style="margin-top: 30px; text-align: center; font-size: 14px;">
                <p><em>This is an official document from YAW ACADEMY. Report ID: ${result.id.substring(0, 8)}</em></p>
            </div>
        </div>
    `;
}

// Generate student Primary report card with combined grading & bills table
function generateStudentPrimaryReportCard(result) {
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
        <div class="student-report-card primary-report print-compact">
            <div class="report-watermark">
                <div class="watermark-content">
                    <h1>YAW ACADEMY</h1>
                    <p>Official Report Card</p>
                </div>
            </div>
            
            <div class="report-header" style="margin-bottom: 15px;">
                <h2 style="margin-bottom: 5px;">YAW ACADEMY</h2>
                <h3 style="margin: 5px 0; padding-bottom: 5px;">PRIMARY SCHOOL TERMINAL REPORT SHEET</h3>
                <div class="report-meta" style="margin-top: 5px;">
                    <div style="display: flex; justify-content: center; gap: 30px; margin: 5px 0;">
                        <span><strong>TERM:</strong> ${result.term || '-'}</span>
                        <span><strong>ACADEMIC YEAR:</strong> ${result.academicYear || '-'}</span>
                        <span><strong>DATE:</strong> ${result.createdAt ? new Date(result.createdAt.seconds * 1000).toLocaleDateString() : '-'}</span>
                    </div>
                </div>
            </div>
            
            <div class="student-info-section" style="margin: 10px 0;">
                <table class="student-info-table">
                    <tr>
                        <td><strong>NAME:</strong></td>
                        <td>${result.studentName || '-'}</td>
                        <td><strong>CLASS:</strong></td>
                        <td>${getClassDisplayName(result.studentClass)}</td>
                    </tr>
                    <tr>
                        <td><strong>POSITION IN CLASS:</strong></td>
                        <td>${result.positionDisplay || result.positionInClass || 'To be calculated'}</td>
                        <td><strong>NEXT TERM BEGINS:</strong></td>
                        <td>${result.nextTermBegins ? formatDate(result.nextTermBegins) : 'To be announced'}</td>
                    </tr>
                </table>
            </div>
            
            ${subjectsHTML ? `
                <div class="subjects-section" style="margin: 10px 0;">
                    <h4>Academic Performance</h4>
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
                                <td><strong>GRAND TOTAL</strong></td>
                                <td colspan="2"></td>
                                <td class="text-center"><strong>${grandTotal.toFixed(1)}</strong></td>
                                <td></td>
                                <td></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            ` : ''}
            
            <!-- SINGLE COMBINED TABLE: Grading System & Bills -->
            <div class="grading-bills-section" style="margin: 10px 0;">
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
            
            <div class="conduct-section compact-layout" style="margin: 10px 0;">
                <h4>Conduct & Evaluation</h4>
                <table class="conduct-table">
                    <tr>
                        <td><strong>ATTENDANCE:</strong></td>
                        <td>${result.attendance || '-'} out of ${result.totalDays || '-'} days</td>
                        <td><strong>PROMOTED TO:</strong></td>
                        <td>${result.promotedTo ? getClassDisplayName(result.promotedTo) : 'Same Class'}</td>
                    </tr>
                    <tr>
                        <td><strong>CONDUCT:</strong></td>
                        <td>${result.conduct || '-'}</td>
                        <td><strong>ATTITUDE:</strong></td>
                        <td>${result.attitude || '-'}</td>
                    </tr>
                    <tr>
                        <td><strong>INTEREST:</strong></td>
                        <td colspan="3">${result.interest || '-'}</td>
                    </tr>
                </table>
            </div>
            
            <div class="remarks-section compact-layout" style="margin: 10px 0;">
                <h4>Teacher Remarks</h4>
                <div class="remarks-box" style="margin: 5px 0; padding: 10px;">
                    <p><strong>Class Teacher's Remarks:</strong></p>
                    <p>${result.teacherRemarks || 'No remarks provided.'}</p>
                </div>
                <div class="remarks-box" style="margin: 5px 0; padding: 10px;">
                    <p><strong>Head Teacher's Remarks:</strong></p>
                    <p>${result.headTeacherRemarks || 'No remarks provided.'}</p>
                </div>
            </div>
            
            <div class="signatures-section" style="margin-top: 20px;">
                <table class="signatures-table">
                    <tr>
                        <td style="padding-top: 30px;">
                            <strong>CLASS TEACHER:</strong><br>
                            ____________________<br>
                            <small>Signature & Stamp</small>
                        </td>
                        <td style="padding-top: 30px;">
                            <strong>HEADMASTER:</strong><br>
                            ____________________<br>
                            <small>Signature & Stamp</small>
                        </td>
                    </tr>
                </table>
            </div>
            
            <div class="report-footer" style="margin-top: 15px;">
                <p><em>Official document from YAW ACADEMY. Report ID: ${result.id.substring(0, 8)}</em></p>
            </div>
        </div>
    `;
}

// Generate student JHS report card
function generateStudentJHSReportCard(result) {
    // Use the same updated format as primary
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
    
    const bills = result.bills || {};
    
    return `
        <div class="student-report-card jhs-report print-compact">
            <div class="report-watermark">
                <div class="watermark-content">
                    <h1>YAW ACADEMY</h1>
                    <p>Official Report Card</p>
                </div>
            </div>
            
            <div class="report-header" style="margin-bottom: 15px;">
                <h2 style="margin-bottom: 5px;">YAW ACADEMY</h2>
                <h3 style="margin: 5px 0; padding-bottom: 5px;">JUNIOR HIGH SCHOOL TERMINAL REPORT SHEET</h3>
                <div class="report-meta" style="margin-top: 5px;">
                    <div style="display: flex; justify-content: center; gap: 30px; margin: 5px 0;">
                        <span><strong>TERM:</strong> ${result.term || '-'}</span>
                        <span><strong>ACADEMIC YEAR:</strong> ${result.academicYear || '-'}</span>
                        <span><strong>DATE:</strong> ${result.createdAt ? new Date(result.createdAt.seconds * 1000).toLocaleDateString() : '-'}</span>
                    </div>
                </div>
            </div>
            
            <div class="student-info-section" style="margin: 10px 0;">
                <table class="student-info-table">
                    <tr>
                        <td><strong>NAME:</strong></td>
                        <td>${result.studentName || '-'}</td>
                        <td><strong>CLASS:</strong></td>
                        <td>${getClassDisplayName(result.studentClass)}</td>
                    </tr>
                    <tr>
                        <td><strong>POSITION IN CLASS:</strong></td>
                        <td>${result.positionDisplay || result.positionInClass || 'To be calculated'}</td>
                        <td><strong>NEXT TERM BEGINS:</strong></td>
                        <td>${result.nextTermBegins ? formatDate(result.nextTermBegins) : 'To be announced'}</td>
                    </tr>
                </table>
            </div>
            
            ${subjectsHTML ? `
                <div class="subjects-section" style="margin: 10px 0;">
                    <h4>Academic Performance</h4>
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
                                <td><strong>GRAND TOTAL</strong></td>
                                <td colspan="2"></td>
                                <td class="text-center"><strong>${grandTotal.toFixed(1)}</strong></td>
                                <td></td>
                                <td></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            ` : ''}
            
            <!-- SINGLE COMBINED TABLE: Grading System & Bills -->
            <div class="grading-bills-section" style="margin: 10px 0;">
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
            
            <div class="conduct-section compact-layout" style="margin: 10px 0;">
                <h4>Conduct & Evaluation</h4>
                <table class="conduct-table">
                    <tr>
                        <td><strong>ATTENDANCE:</strong></td>
                        <td>${result.attendance || '-'} out of ${result.totalDays || '-'} days</td>
                        <td><strong>PROMOTED TO:</strong></td>
                        <td>${result.promotedTo ? getClassDisplayName(result.promotedTo) : 'Same Class'}</td>
                    </tr>
                    <tr>
                        <td><strong>CONDUCT:</strong></td>
                        <td>${result.conduct || '-'}</td>
                        <td><strong>ATTITUDE:</strong></td>
                        <td>${result.attitude || '-'}</td>
                    </tr>
                    <tr>
                        <td><strong>INTEREST:</strong></td>
                        <td colspan="3">${result.interest || '-'}</td>
                    </tr>
                </table>
            </div>
            
            <div class="remarks-section compact-layout" style="margin: 10px 0;">
                <h4>Teacher Remarks</h4>
                <div class="remarks-box" style="margin: 5px 0; padding: 10px;">
                    <p><strong>Class Teacher's Remarks:</strong></p>
                    <p>${result.teacherRemarks || 'No remarks provided.'}</p>
                </div>
                <div class="remarks-box" style="margin: 5px 0; padding: 10px;">
                    <p><strong>Head Teacher's Remarks:</strong></p>
                    <p>${result.headTeacherRemarks || 'No remarks provided.'}</p>
                </div>
            </div>
            
            <div class="signatures-section" style="margin-top: 20px;">
                <table class="signatures-table">
                    <tr>
                        <td style="padding-top: 30px;">
                            <strong>CLASS TEACHER:</strong><br>
                            ____________________<br>
                            <small>Signature & Stamp</small>
                        </td>
                        <td style="padding-top: 30px;">
                            <strong>HEADMASTER:</strong><br>
                            ____________________<br>
                            <small>Signature & Stamp</small>
                        </td>
                    </tr>
                </table>
            </div>
            
            <div class="report-footer" style="margin-top: 15px;">
                <p><em>Official document from YAW ACADEMY. Report ID: ${result.id.substring(0, 8)}</em></p>
            </div>
        </div>
    `;
}

// Print current report card
function printCurrentReportCard() {
    const printContent = document.getElementById('reportCardView').innerHTML;
    const originalContent = document.body.innerHTML;
    
    document.body.innerHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <title></title>  <!-- CHANGED: Empty title -->
            <style>
                @page {
                    margin: 0.5cm;
                    size: A4;
                }
                
                @page :first {
                    margin-top: 0.5cm;
                }
                
                body { 
                    font-family: 'Times New Roman', serif; 
                    margin: 0; 
                    padding: 10px;  /* Reduced from 20px */
                    background-color: white;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                .student-report-card {
                    border: 2px solid #000;
                    padding: 20px;  /* Reduced from 30px */
                    position: relative;
                    background-color: white;
                    margin: 0;
                }
                .report-watermark {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    opacity: 0.1;
                    z-index: 1;
                    text-align: center;
                }
                .watermark-content h1 {
                    font-size: 60px;
                    margin: 0;
                    color: #ccc;
                }
                .report-header {
                    text-align: center;
                    margin-bottom: 15px;  /* Reduced from 30px */
                    position: relative;
                    z-index: 2;
                }
                .report-header h2 {
                    margin: 0;
                    font-size: 28px;
                }
                .report-header h3 {
                    margin: 10px 0;
                    font-size: 20px;
                    border-bottom: 2px solid #000;
                    padding-bottom: 5px;  /* Reduced from 10px */
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 8px 0;  /* Reduced from 10px */
                    position: relative;
                    z-index: 2;
                }
                th, td {
                    border: 1px solid #000;
                    padding: 6px;  /* Reduced from 8px */
                    text-align: left;
                }
                th {
                    background-color: #f5f5f5;
                    font-weight: bold;
                }
                .text-center { text-align: center; }
                .total-row { background-color: #f0f0f0; font-weight: bold; }
                .signatures-table { border: none; margin-top: 20px; }  /* Reduced from 40px */
                .signatures-table td { 
                    border: none; 
                    width: 50%; 
                    text-align: center;
                    padding-top: 20px;  /* Reduced from 50px */
                }
                .report-footer {
                    text-align: center;
                    margin-top: 15px;  /* Reduced from 40px */
                    font-size: 10px;  /* Reduced from 12px */
                    color: #666;
                    position: relative;
                    z-index: 2;
                }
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

// Print specific result
async function printResult(resultId) {
    try {
        const resultDoc = await db.collection('results').doc(resultId).get();
        if (resultDoc.exists) {
            const result = {
                id: resultDoc.id,
                ...resultDoc.data()
            };
            
            displayStudentReportCard(result);
            setTimeout(() => {
                printCurrentReportCard();
            }, 500);
        }
    } catch (error) {
        console.error('Error printing result:', error);
        showMessage('Error printing: ' + error.message, 'error');
    }
}

// Download current report card
function downloadCurrentReportCard() {
    showMessage('PDF download feature coming soon.', 'info');
}

// Download specific result
function downloadResult(resultId) {
    showMessage('Download feature coming soon.', 'info');
}

// Download all results
function downloadAllResults() {
    showMessage('Bulk download feature coming soon.', 'info');
}

// Print all results
function printAllMyResults() {
    showMessage('Bulk print feature coming soon.', 'info');
}

// Share report card
function shareReportCard() {
    showMessage('Share feature coming soon.', 'info');
}

// Clear filters
function clearFilters() {
    document.getElementById('filterYear').value = 'all';
    document.getElementById('filterTerm').value = 'all';
    document.getElementById('sortBy').value = 'date';
    loadMyResults();
}

// Close modal
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Export functions for use in HTML
window.initializeViewResultsPage = initializeViewResultsPage;
window.loadMyResults = loadMyResults;
window.viewResultDetails = viewResultDetails;
window.printResult = printResult;
window.downloadResult = downloadResult;
window.downloadAllResults = downloadAllResults;
window.printAllMyResults = printAllMyResults;
window.printCurrentReportCard = printCurrentReportCard;
window.downloadCurrentReportCard = downloadCurrentReportCard;
window.shareReportCard = shareReportCard;
window.clearFilters = clearFilters;
window.closeModal = closeModal;

// NEW: Export helper functions
window.getClassDisplayName = getClassDisplayName;
window.isEarlyYearsClass = isEarlyYearsClass;
window.isCrecheClass = isCrecheClass;
window.isPrimaryClass = isPrimaryClass;
window.isJHSClass = isJHSClass;