// ============================================
// TEACHER DASHBOARD LOGIC - UPDATED
// ============================================

let currentTeacher = null;
let assignedClasses = [];
let classStudents = [];
let currentAssignedClass = null;
let teacherData = null;

// Initialize teacher dashboard
async function initializeTeacherDashboard() {
    console.log('Initializing teacher dashboard...');
    
    try {
        // Show loading
        document.getElementById('loading').style.display = 'block';
        
        // Get current user
        currentTeacher = auth.currentUser;
        if (!currentTeacher) {
            window.location.href = 'login.html';
            return;
        }
        
        // Get teacher details
        const teacherDoc = await db.collection('teachers').doc(currentTeacher.uid).get();
        
        if (teacherDoc.exists) {
            teacherData = teacherDoc.data();
            
            // Display teacher information
            document.getElementById('teacherName').textContent = teacherData.fullName || teacherData.name || 'Teacher';
            document.getElementById('teacherEmail').textContent = currentTeacher.email;
            
            // Display teacher qualification if available
            const qualificationElement = document.getElementById('teacherQualification');
            if (qualificationElement && teacherData.qualification) {
                qualificationElement.textContent = teacherData.qualification;
            }
            
            // Display teacher subjects if available
            const subjectsElement = document.getElementById('teacherSubjects');
            if (subjectsElement && teacherData.subjects) {
                subjectsElement.textContent = teacherData.subjects;
            }
            
            // Load teacher's assigned class
            await loadAssignedClass(teacherData);
            
            // Update dashboard stats
            updateTeacherDashboardStats();
            
            // NEW: Count teacher announcements
            await countTeacherAnnouncements();
        } else {
            // Try to get from users collection as fallback
            const userDoc = await db.collection('users').doc(currentTeacher.uid).get();
            if (userDoc.exists) {
                const userData = userDoc.data();
                document.getElementById('teacherName').textContent = userData.name || 'Teacher';
                document.getElementById('teacherEmail').textContent = currentTeacher.email;
            }
        }
        
        // Setup event listeners
        setupTeacherEventListeners();
        
        // Hide loading
        document.getElementById('loading').style.display = 'none';
        
        showMessage('Teacher dashboard loaded successfully!', 'success');
        
    } catch (error) {
        console.error('Error initializing teacher dashboard:', error);
        showMessage('Error loading dashboard: ' + error.message, 'error');
        document.getElementById('loading').style.display = 'none';
    }
}

// ============================================
// ANNOUNCEMENT COUNTING FOR TEACHERS
// ============================================

// NEW: Count announcements for teachers (teachers see public + teacher-only announcements)
async function countTeacherAnnouncements() {
    try {
        console.log('Counting teacher announcements...');
        
        // Get ALL announcements
        const snapshot = await db.collection('announcements').get();
        
        let teacherAnnouncementCount = 0;
        
        // Filter for teacher announcements (teacher or public)
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.audience === 'teacher' || data.audience === 'public') {
                teacherAnnouncementCount++;
            }
        });
        
        // Update sidebar count - FIXED: Using correct ID for teacher dashboard
        const sidebarCount = document.getElementById('teacherAnnouncementCount');
        if (sidebarCount) {
            sidebarCount.textContent = teacherAnnouncementCount;
            console.log(`Updated teacher announcement count to: ${teacherAnnouncementCount}`);
        } else {
            console.error('Teacher announcement count element not found! Looking for: teacherAnnouncementCount');
            // Try alternative ID
            const altCount = document.getElementById('announcementCount');
            if (altCount) {
                altCount.textContent = teacherAnnouncementCount;
                console.log('Found alternative ID (announcementCount), updated count');
            }
        }
        
        console.log(`Teacher announcement count: ${teacherAnnouncementCount}`);
        return teacherAnnouncementCount;
        
    } catch (error) {
        console.error('Error counting teacher announcements:', error);
        
        // Set to 0 on error
        const sidebarCount = document.getElementById('teacherAnnouncementCount');
        if (sidebarCount) sidebarCount.textContent = '0';
        
        return 0;
    }
}

// Load teacher's assigned class
async function loadAssignedClass(teacherData) {
    try {
        // Get teacher's assigned classes (should be an array with one class)
        const teacherClasses = teacherData.assignedClasses || [];
        
        if (teacherClasses.length === 0) {
            console.log('No classes assigned to teacher');
            
            const classInfoElement = document.getElementById('assignedClassInfo');
            if (classInfoElement) {
                classInfoElement.textContent = 'No class assigned yet. Contact administrator.';
            }
            return;
        }
        
        // Teacher should have only one assigned class
        const assignedClassId = teacherClasses[0];
        
        // Get class details (you might want to create a classes collection for more details)
        // For now, we'll use the class ID as the name
        currentAssignedClass = {
            id: assignedClassId,
            name: assignedClassId.toUpperCase(),
            students: 0,
            subjects: teacherData.subjects ? teacherData.subjects.split(', ') : []
        };
        
        // Get actual student count for this class (active students only)
        const studentsSnapshot = await db.collection('students')
            .where('class', '==', assignedClassId)
            .get();
        
        currentAssignedClass.students = studentsSnapshot.docs.filter(doc => doc.data().isActive !== false).length;
        
        // Update class info display
        const classInfoElement = document.getElementById('assignedClassInfo');
        if (classInfoElement) {
            classInfoElement.innerHTML = `
                <strong>${currentAssignedClass.name}</strong> - 
                ${currentAssignedClass.students} Students
            `;
            
            // Add subjects if available
            if (teacherData.subjects) {
                const subjectsList = document.createElement('div');
                subjectsList.className = 'subjects-list';
                subjectsList.innerHTML = `<strong>Subjects:</strong> ${AppUtils.sanitizeInput(teacherData.subjects)}`;
                classInfoElement.appendChild(subjectsList);
            }
        }
        
        // Auto-load students for the assigned class
        setTimeout(() => {
            loadClassStudentsForAssignedClass();
        }, 500);
        
    } catch (error) {
        console.error('Error loading assigned class:', error);
        
        // Show default message
        const classInfoElement = document.getElementById('assignedClassInfo');
        if (classInfoElement) {
            classInfoElement.textContent = 'Error loading class information.';
        }
    }
}

// Update teacher dashboard statistics
function updateTeacherDashboardStats() {
    if (!currentAssignedClass || !teacherData) return;
    
    // Update dashboard stats
    const classCountElement = document.getElementById('classCount');
    if (classCountElement) {
        classCountElement.textContent = 1; // Only one assigned class
    }
    
    document.getElementById('totalStudents').textContent = currentAssignedClass.students;
    
    // Count subjects
    let subjectsCount = 0;
    if (teacherData.subjects) {
        const subjectsArray = teacherData.subjects.split(',').map(s => s.trim());
        subjectsCount = subjectsArray.length;
    }
    document.getElementById('subjectsCount').textContent = subjectsCount;
}

// Load students for assigned class
async function loadClassStudentsForAssignedClass() {
    if (!currentAssignedClass) {
        showMessage('No class assigned to you yet.', 'info');
        return;
    }
    
    try {
        const classStudentsCountElement = document.getElementById('classStudentsCount');
        if (classStudentsCountElement) {
            classStudentsCountElement.textContent = 'Loading...';
        }
        
        // Query ONLY students in this specific class
        const snapshot = await db.collection('students')
            .where('class', '==', currentAssignedClass.id)
            .orderBy('firstName')
            .get();
        
        classStudents = [];
        snapshot.forEach(doc => {
            const studentData = doc.data();
            if (studentData.isActive !== false) {
                classStudents.push({
                    id: doc.id,
                    ...studentData
                });
            }
        });
        
        if (classStudentsCountElement) {
            classStudentsCountElement.textContent = classStudents.length;
        }
        renderClassStudents();
        
        // Update the total students count
        if (document.getElementById('totalStudents')) {
            document.getElementById('totalStudents').textContent = classStudents.length;
        }
        
    } catch (error) {
        console.error('Error loading class students:', error);
        showMessage('Error loading students: ' + error.message, 'error');
    }
}

// Load students for selected class (kept for compatibility)
async function loadClassStudents() {
    if (!currentAssignedClass) {
        showMessage('No class assigned to you yet.', 'info');
        return;
    }
    
    try {
        const classStudentsCountElement = document.getElementById('classStudentsCount');
        if (classStudentsCountElement) {
            classStudentsCountElement.textContent = 'Loading...';
        }
        
        // Query students in the assigned class ONLY
        const snapshot = await db.collection('students')
            .where('class', '==', currentAssignedClass.id)
            .orderBy('firstName')
            .get();
        
        classStudents = [];
        snapshot.forEach(doc => {
            const studentData = doc.data();
            if (studentData.isActive !== false) {
                classStudents.push({
                    id: doc.id,
                    ...studentData
                });
            }
        });
        
        if (classStudentsCountElement) {
            classStudentsCountElement.textContent = classStudents.length;
        }
        renderClassStudents();
        
    } catch (error) {
        console.error('Error loading class students:', error);
        showMessage('Error loading students: ' + error.message, 'error');
    }
}

function renderClassStudents() {
    const table = document.getElementById('classStudentsTable');
    
    if (!table) return;
    
    if (classStudents.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <i class="fas fa-user-graduate"></i>
                    <p>No students found in your assigned class.</p>
                </td>
            </tr>
        `;
        return;
    }
    
    let tableHTML = '';
    classStudents.forEach((student, index) => {
        const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim();
        const gender = student.gender || 'N/A';
        const parentPhone = student.parentPhone || 'N/A';
        const dob = student.dateOfBirth || student.dob || 'N/A';
        
        tableHTML += `
            <tr>
                <td>${index + 1}</td>
                <td><strong>${AppUtils.sanitizeInput(fullName || 'Unnamed Student')}</strong></td>
                <td>${AppUtils.sanitizeInput(gender)}</td>
                <td>${AppUtils.sanitizeInput(parentPhone)}</td>
                <td>${AppUtils.sanitizeInput(dob)}</td>
                <td>
                    <button class="btn-outline btn-sm" onclick="viewStudent('${student.id}')">
                        <i class="fas fa-user"></i> Profile
                    </button>
                </td>
            </tr>
        `;
    });
    
    table.innerHTML = tableHTML;
}

// Setup event listeners for teacher dashboard
function setupTeacherEventListeners() {
    // Sidebar navigation
    document.querySelectorAll('.sidebar-nav a[data-section]').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('data-section');
            showSection(section);
        });
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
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
    document.getElementById(sectionId + 'Section').classList.add('active');
    
    // Activate corresponding nav link
    const navLink = document.querySelector(`.sidebar-nav a[data-section="${sectionId}"]`);
    if (navLink) {
        navLink.classList.add('active');
    }
}

// Modal functions
function showEnterResultsModal() {
    document.getElementById('enterResultsModal').style.display = 'flex';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Simplified functions (placeholders)
function viewClass(classId) {
    showMessage(`Viewing assigned class - ${currentAssignedClass ? currentAssignedClass.name : 'No class assigned'}`, 'info');
    showSection('classes');
}

function viewStudent(studentId) {
    const student = classStudents.find(s => s && s.id === studentId);
    if (!student) {
        showMessage('Student details are not available in your roster.', 'error');
        return;
    }
    
    const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'N/A';
    const esc = (value) => AppUtils.sanitizeInput(value);
    
    document.getElementById('studentProfileBody').innerHTML = `
        <div class="profile-detail-section">
            <h3>${esc(fullName)}</h3>
            <p class="profile-subtitle">${esc(getClassDisplayName(student.class))}</p>
        </div>
        <table class="profile-detail-table">
            <tr>
                <td><i class="fas fa-id-card"></i> Student ID</td>
                <td>${esc(student.studentId || 'N/A')}</td>
            </tr>
            <tr>
                <td><i class="fas fa-birthday-cake"></i> Date of Birth</td>
                <td>${esc(student.dateOfBirth || student.dob || 'N/A')}</td>
            </tr>
            <tr>
                <td><i class="fas fa-venus-mars"></i> Gender</td>
                <td>${esc(student.gender || 'N/A')}</td>
            </tr>
            <tr>
                <td><i class="fas fa-phone"></i> Parent / Guardian Phone</td>
                <td>${esc(student.parentPhone || 'N/A')}</td>
            </tr>
            <tr>
                <td><i class="fas fa-envelope"></i> Email</td>
                <td>${esc(student.email || 'N/A')}</td>
            </tr>
            <tr>
                <td><i class="fas fa-home"></i> Address</td>
                <td>${esc(student.address || 'N/A')}</td>
            </tr>
        </table>
    `;
    
    document.getElementById('studentProfileModal').style.display = 'flex';
}

// Export functions
window.showSection = showSection;
window.showEnterResultsModal = showEnterResultsModal;
window.closeModal = closeModal;
window.loadClassStudents = loadClassStudents;
window.viewClass = viewClass;
window.viewStudent = viewStudent;

// NEW: Export announcement function
window.countTeacherAnnouncements = countTeacherAnnouncements;