// ============================================
// STUDENT DASHBOARD LOGIC - UPDATED VERSION
// Updated with new class structure: Nursery 1/2 and Kindergarten 1/2
// ============================================

let currentStudent = null;
let studentData = null;
let assignedTeacherInfo = null;

// Class display names and helpers now come from js/school-data.js

// Initialize student dashboard
async function initializeStudentDashboard() {
    console.log('Initializing student dashboard...');
    
    try {
        // Show loading
        document.getElementById('loading').style.display = 'block';
        
        // Get current user
        currentStudent = auth.currentUser;
        if (!currentStudent) {
            window.location.href = 'login.html';
            return;
        }
        
        // Get student details
        await loadStudentDetails();
        
        // Get assigned teacher information
        await loadAssignedTeacherInfo();
        
        // NEW: Count student announcements
        await countStudentAnnouncements();
        
        // Setup event listeners
        setupStudentEventListeners();
        
        // Hide loading
        document.getElementById('loading').style.display = 'none';
        
        showMessage('Dashboard loaded successfully!', 'success');
        
    } catch (error) {
        console.error('Error initializing student dashboard:', error);
        showMessage('Error loading dashboard: ' + error.message, 'error');
        document.getElementById('loading').style.display = 'none';
    }
}

// ============================================
// ANNOUNCEMENT COUNTING FOR STUDENTS
// ============================================

// NEW: Count announcements for students (students see public + student-only announcements)
async function countStudentAnnouncements() {
    try {
        console.log('Counting student announcements...');
        
        // Get ALL announcements
        const snapshot = await db.collection('announcements').get();
        
        let studentAnnouncementCount = 0;
        
        // Filter for student announcements (student or public)
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.audience === 'student' || data.audience === 'public') {
                studentAnnouncementCount++;
            }
        });
        
        // Update sidebar count - FIXED: Using correct ID for student dashboard
        const sidebarCount = document.getElementById('studentAnnouncementCount');
        if (sidebarCount) {
            sidebarCount.textContent = studentAnnouncementCount;
            console.log(`Updated student announcement count to: ${studentAnnouncementCount}`);
        } else {
            console.error('Student announcement count element not found! Looking for: studentAnnouncementCount');
            // Try alternative ID
            const altCount = document.getElementById('announcementCount');
            if (altCount) {
                altCount.textContent = studentAnnouncementCount;
                console.log('Found alternative ID (announcementCount), updated count');
            }
        }
        
        console.log(`Student announcement count: ${studentAnnouncementCount}`);
        return studentAnnouncementCount;
        
    } catch (error) {
        console.error('Error counting student announcements:', error);
        
        // Set to 0 on error
        const sidebarCount = document.getElementById('studentAnnouncementCount');
        if (sidebarCount) sidebarCount.textContent = '0';
        
        return 0;
    }
}

// Load student details from database
async function loadStudentDetails() {
    try {
        // Get student details from users collection
        const userDoc = await db.collection('users').doc(currentStudent.uid).get();
        
        if (userDoc.exists) {
            const userData = userDoc.data();
            
            // Try to get detailed student info
            const studentDoc = await db.collection('students').doc(currentStudent.uid).get();
            
            if (studentDoc.exists) {
                studentData = studentDoc.data();
                
                // Display student information
                const fullName = `${studentData.firstName || ''} ${studentData.lastName || ''}`.trim();
                const classDisplayName = getClassDisplayName(studentData.class);
                
                document.getElementById('studentName').textContent = fullName || userData.name || 'Student';
                document.getElementById('studentClass').textContent = `Class: ${classDisplayName}`;
                document.getElementById('studentFullName').textContent = fullName || 'Not set';
                document.getElementById('studentId').textContent = studentData.studentId || currentStudent.uid.substring(0, 8);
                document.getElementById('studentClassInfo').textContent = classDisplayName;
                document.getElementById('studentGender').textContent = studentData.gender || 'Not set';
                document.getElementById('studentDOB').textContent = studentData.dateOfBirth || 'Not set';
                document.getElementById('parentPhone').textContent = studentData.parentPhone || 'Not set';
                
                // Update the stats card with class level
                const classLevelElement = document.getElementById('totalSubjectsCount');
                if (classLevelElement) {
                    classLevelElement.textContent = classDisplayName;
                }
                
            } else {
                // Fallback to user data
                document.getElementById('studentName').textContent = userData.name || 'Student';
                document.getElementById('studentClass').textContent = 'Class: Not assigned';
                document.getElementById('studentFullName').textContent = userData.name || 'Not set';
                document.getElementById('studentId').textContent = currentStudent.uid.substring(0, 8);
                
                // Update stats card
                const classLevelElement = document.getElementById('totalSubjectsCount');
                if (classLevelElement) {
                    classLevelElement.textContent = 'Not assigned';
                }
            }
        }
        
    } catch (error) {
        console.error('Error loading student details:', error);
        
        // Update stats card on error
        const classLevelElement = document.getElementById('totalSubjectsCount');
        if (classLevelElement) {
            classLevelElement.textContent = 'Error';
        }
    }
}

// Load assigned teacher information - FIXED WITH BETTER ERROR HANDLING
async function loadAssignedTeacherInfo() {
    try {
        if (!studentData || !studentData.class) {
            console.log('No student class found, cannot find teacher');
            
            // Update UI to show no teacher assigned
            updateTeacherInfoUI('Not assigned yet', 'N/A');
            return;
        }
        
        // Find teacher assigned to the same class as student
        const teachersSnapshot = await db.collection('teachers')
            .where('assignedClasses', 'array-contains', studentData.class)
            .limit(1)
            .get();
        
        if (teachersSnapshot.empty) {
            console.log('No teacher found for class:', studentData.class);
            
            // Try alternative query - maybe teachers are stored differently
            try {
                const teachersSnapshot2 = await db.collection('teachers')
                    .where('class', '==', studentData.class)
                    .limit(1)
                    .get();
                    
                if (!teachersSnapshot2.empty) {
                    teachersSnapshot2.forEach(doc => {
                        assignedTeacherInfo = doc.data();
                        if (assignedTeacherInfo.isActive === false) {
                            updateTeacherInfoUI('Not assigned yet', 'N/A');
                            return;
                        }
                        updateTeacherInfoUI(
                            assignedTeacherInfo.fullName || assignedTeacherInfo.name || 'Not set',
                            assignedTeacherInfo.phone || assignedTeacherInfo.phoneNumber || 'N/A'
                        );
                        console.log('Assigned teacher found via class field:', assignedTeacherInfo.fullName);
                    });
                    return;
                }
            } catch (error2) {
                console.log('Alternative query also failed:', error2.message);
            }
            
            // Update UI to show no teacher assigned
            updateTeacherInfoUI('Not assigned yet', 'N/A');
            return;
        }
        
        // Get the first teacher (should be only one per class)
        teachersSnapshot.forEach(doc => {
            assignedTeacherInfo = doc.data();
            
            // Skip deactivated teachers
            if (assignedTeacherInfo.isActive === false) {
                updateTeacherInfoUI('Not assigned yet', 'N/A');
                return;
            }
            
            // Display teacher information on dashboard
            updateTeacherInfoUI(
                assignedTeacherInfo.fullName || assignedTeacherInfo.name || 'Not set',
                assignedTeacherInfo.phone || assignedTeacherInfo.phoneNumber || 'N/A'
            );
            
            console.log('Assigned teacher found via assignedClasses:', assignedTeacherInfo.fullName);
        });
        
    } catch (error) {
        console.error('Error loading assigned teacher info:', error);
        
        // More detailed error message
        if (error.code === 'permission-denied') {
            console.error('PERMISSION DENIED: Students cannot read teachers collection. Update Firestore rules.');
            updateTeacherInfoUI('Permission Error', 'Update Firestore Rules');
        } else {
            updateTeacherInfoUI('Error loading', 'Check console');
        }
    }
}

// Helper function to update teacher info UI
function updateTeacherInfoUI(teacherName, teacherPhone) {
    const teacherNameElement = document.getElementById('assignedTeacherName');
    const teacherPhoneElement = document.getElementById('assignedTeacherPhone');
    
    if (teacherNameElement) {
        teacherNameElement.textContent = teacherName;
    }
    if (teacherPhoneElement) {
        teacherPhoneElement.textContent = teacherPhone;
    }
}

// ADDED: Missing loadAndPrintResults function
function loadAndPrintResults() {
    console.log('loadAndPrintResults called - redirecting to view-results.html');
    
    // For now, just redirect to the view results page
    // In the future, this could generate a printable PDF
    window.open('view-results.html', '_blank');
    
    // Show message
    showMessage('Opening results page...', 'info');
}

// Load student results from database - shown on the dashboard
async function loadStudentResults() {
    const container = document.getElementById('resultsContainer');
    if (!container) return;
    
    if (!currentStudent) return;
    
    try {
        container.innerHTML = `
            <div class="loading-indicator" style="display:block; position:static;">
                <i class="fas fa-spinner fa-spin"></i> Loading results...
            </div>
        `;
        
        const snapshot = await db.collection('results')
            .where('studentId', '==', currentStudent.uid)
            .orderBy('createdAt', 'desc')
            .limit(10)
            .get();
        
        if (snapshot.empty) {
            container.innerHTML = `
                <div class="placeholder-content">
                    <i class="fas fa-chart-bar"></i>
                    <h3>No results yet</h3>
                    <p>Your results will appear here once your teachers publish them.</p>
                </div>
            `;
            return;
        }
        
        let resultsHTML = '<div class="results-summary-list">';
        snapshot.forEach(doc => {
            const result = doc.data();
            
            // Calculate average score
            let avgScore = 0;
            if (result.subjects && result.subjects.length > 0) {
                const subjectTotal = result.subjects.reduce((sum, subject) => sum + (Number(subject.totalScore) || 0), 0);
                avgScore = subjectTotal / result.subjects.length;
            }
            
            const date = result.createdAt ? 
                new Date(result.createdAt.seconds * 1000).toLocaleDateString() : '';
            
            const positionDisplay = result.positionDisplay ? ` | Position: ${AppUtils.sanitizeInput(result.positionDisplay)}` : '';
            
            resultsHTML += `
                <div class="results-summary-card">
                    <div class="results-summary-main">
                        <h4>${AppUtils.sanitizeInput(result.term)} - ${AppUtils.sanitizeInput(result.academicYear || 'N/A')}</h4>
                        <span class="badge">${AppUtils.sanitizeInput(getClassDisplayName(result.studentClass))}</span>
                    </div>
                    <div class="results-summary-info">
                        <span class="stat-value">${avgScore.toFixed(1)}% Average</span>
                        <span class="stat-label">${AppUtils.sanitizeInput(date)}</span>
                        <span class="stat-label">${positionDisplay}</span>
                    </div>
                </div>
            `;
        });
        resultsHTML += '</div>';
        
        container.innerHTML = resultsHTML;
        
    } catch (error) {
        console.error('Error loading dashboard results:', error);
        container.innerHTML = `
            <div class="placeholder-content">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Could not load your results right now.</p>
            </div>
        `;
    }
}

// Setup event listeners
function setupStudentEventListeners() {
    // Sidebar navigation
    document.querySelectorAll('.sidebar-nav a[data-section]').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('data-section');
            showSection(section);
        });
    });
}

// Section navigation
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove active class from all nav links
    document.querySelectorAll('.sidebar-nav a').forEach(link => {
        link.classList.remove('active');
    });
    
    // Show selected section
    const sectionElement = document.getElementById(sectionId + 'Section');
    if (sectionElement) {
        sectionElement.classList.add('active');
    }
    
    // Activate corresponding nav link
    const navLink = document.querySelector(`.sidebar-nav a[data-section="${sectionId}"]`);
    if (navLink) {
        navLink.classList.add('active');
    }
    
    // If results section is shown, load the student's recent results
    if (sectionId === 'results') {
        loadStudentResults();
    }
}

// Other functions - UPDATED FOR COMING SOON
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

function downloadResultsPDF() {
    showMessage('PDF download feature is coming soon.', 'info');
}

function downloadMaterials() {
    showMessage('Download materials feature is coming soon.', 'info');
}

function contactTeacher() {
    if (!assignedTeacherInfo) {
        showMessage('No teacher assigned to your class yet.', 'info');
        return;
    }
    
    const teacherName = assignedTeacherInfo.fullName || assignedTeacherInfo.name || 'Your teacher';
    const teacherPhone = assignedTeacherInfo.phone || assignedTeacherInfo.phoneNumber || 'N/A';
    
    showMessage(`Contact: ${teacherName}<br>Phone: ${teacherPhone}`, 'info');
}

// Export functions
window.showSection = showSection;
window.loadStudentResults = loadStudentResults;
window.loadAndPrintResults = loadAndPrintResults; // NOW DEFINED
window.closeModal = closeModal;
window.downloadResultsPDF = downloadResultsPDF;
window.downloadMaterials = downloadMaterials;
window.contactTeacher = contactTeacher;

// NEW: Export announcement function
window.countStudentAnnouncements = countStudentAnnouncements;