// ============================================
// STUDENT DASHBOARD LOGIC - UPDATED VERSION
// Updated with new class structure: Nursery 1/2 and Kindergarten 1/2
// ============================================

let currentStudent = null;
let studentData = null;
let assignedTeacherInfo = null;

// NEW: Class display mapping
const classDisplayMap = {
    'creche': 'Crèche',
    'nursery1': 'Nursery 1',
    'nursery2': 'Nursery 2',
    'kg1': 'Kindergarten 1',
    'kg2': 'Kindergarten 2',
    'basic1': 'Basic 1',
    'basic2': 'Basic 2',
    'basic3': 'Basic 3',
    'basic4': 'Basic 4',
    'basic5': 'Basic 5',
    'basic6': 'Basic 6',
    'jhs1': 'JHS 1',
    'jhs2': 'JHS 2',
    'jhs3': 'JHS 3'
};

// NEW: Get display name for class
function getClassDisplayName(classValue) {
    return classDisplayMap[classValue] || classValue.toUpperCase();
}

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

// Get and update student subjects (REMOVED - as per instructions)
async function updateStudentSubjects() {
    // This function is no longer needed as per instructions
    // Subjects section has been removed from student dashboard
    return;
}

// Load student results from database - SIMPLIFIED FOR COMING SOON
async function loadStudentResults() {
    // This function is kept for compatibility but shows coming soon message
    showMessage('Results section is coming soon. Please check back later.', 'info');
    
    // If there's a results container, show coming soon message
    const container = document.getElementById('resultsContainer');
    if (container) {
        container.innerHTML = `
            <div class="placeholder-content">
                <i class="fas fa-tools" style="color: #FF9800; font-size: 48px;"></i>
                <h2>Coming Soon</h2>
                <p>The results section is currently being updated. Please check back later.</p>
                <p>You will be able to view and download your academic results here.</p>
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
    
    // If results section is shown, show coming soon message
    if (sectionId === 'results') {
        const container = document.getElementById('resultsContainer');
        if (container) {
            setTimeout(() => {
                container.innerHTML = `
                    <div class="placeholder-content">
                        <i class="fas fa-tools" style="color: #FF9800; font-size: 48px;"></i>
                        <h2>Coming Soon</h2>
                        <p>The results section is currently being updated. Please check back later.</p>
                        <p>You will be able to view and download your academic results here.</p>
                    </div>
                `;
            }, 100);
        }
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