// ============================================
// ADMIN DASHBOARD LOGIC - UPDATED
// ============================================
// This file handles all admin dashboard functionality
// ============================================

console.log('Admin.js loaded - Teacher functions available:');
console.log('saveNewTeacher function exists:', typeof saveNewTeacher);
console.log('showCreateTeacherModal function exists:', typeof showCreateTeacherModal);
let currentUser = null;
let students = [];
let teachers = [];
let editingStudentId = null;
let editingTeacherId = null;
let currentPage = 1;
const itemsPerPage = 10;

// Class levels, promotion flow and class helpers now come from js/school-data.js

// Qualification options for dropdown
const qualificationOptions = [
    'Senior High School (SHS)',
    'Diploma',
    'HND',
    'Bachelor\'s Degree',
    'Master\'s Degree',
    'PhD',
    'Other'
];

// Subject options for dropdown
const subjectOptions = [
    'Mathematics',
    'English Language',
    'Science',
    'Social Studies',
    'ICT',
    'Career Technology',
    'Religious & Moral Education (RME)',
    'French',
    'Creative Arts',
    'Physical Education',
    'Ghanaian Language',
    'History',
    'Geography',
    'Economics',
    'Chemistry',
    'Physics',
    'Biology',
    'Our World Our People',
    'Agricultural Science'
];

// ============================================
// PART D: Simple auth check for dashboard
// ============================================

// Simple auth check for dashboard
function checkDashboardAuth() {
    return new Promise((resolve) => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            unsubscribe();
            
            if (!user) {
                console.log('No user, redirecting to login');
                window.location.href = 'login.html';
                resolve(false);
                return;
            }
            
            // Quick check - if we're on admin dashboard and user exists, proceed
            // Detailed role check will happen in initializeDashboard
            console.log('User exists, proceeding to dashboard');
            resolve(true);
        });
    });
}

// ============================================
// DASHBOARD INITIALIZATION
// ============================================

// Initialize dashboard
async function initializeDashboard() {
    console.log('Initializing admin dashboard...');
    
    // PART D: Quick auth check first
    const shouldProceed = await checkDashboardAuth();
    if (!shouldProceed) {
        return;
    }
    
    try {
        // Show loading
        document.getElementById('loading').style.display = 'block';
        
        // Wait for authentication to be ready
        await new Promise(resolve => {
            const unsubscribe = auth.onAuthStateChanged((user) => {
                unsubscribe(); // Stop listening
                resolve(user);
            });
        });
        
        // Get current user
        currentUser = auth.currentUser;
        console.log('Current user:', currentUser ? currentUser.email : 'No user');
        
        if (!currentUser) {
            console.log('No user, redirecting to login');
            window.location.href = 'login.html';
            return;
        }
        
        // PART B: Check if user is admin (simpler check)
        try {
            const userDoc = await db.collection('users').doc(currentUser.uid).get();
            if (!userDoc.exists || userDoc.data().role !== 'admin') {
                console.log('User is not admin, redirecting...');
                window.location.href = 'login.html';
                return;
            }
            console.log('User confirmed as admin');
        } catch (error) {
            console.error('Error checking admin role:', error);
            window.location.href = 'login.html';
            return;
        }
        
        // Get user details from Firestore
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        if (userDoc.exists) {
            const userData = userDoc.data();
            document.getElementById('adminName').textContent = userData.name || 'Administrator';
            document.getElementById('adminEmail').textContent = currentUser.email;
            
            // Store admin email for later use (after creating new users)
            localStorage.setItem('adminEmail', currentUser.email);
        }
        
        // Load all data
        await Promise.all([
            loadStatistics(),
            loadStudents(),
            loadTeachers(),
            loadEnrollmentTable()
        ]);
        
        // Setup event listeners
        setupEventListeners();
        
        // Hide loading
        document.getElementById('loading').style.display = 'none';
        
        // Show success message
        showMessage('Dashboard loaded successfully!', 'success');
        
    } catch (error) {
        console.error('Error initializing dashboard:', error);
        showMessage('Error loading dashboard: ' + error.message, 'error');
        document.getElementById('loading').style.display = 'none';
    }
}

// ============================================
// STATISTICS & CHARTS
// ============================================

async function loadStatistics() {
    try {
        // Count students
        const studentsSnapshot = await db.collection('students').get();
        const studentCount = studentsSnapshot.size;
        document.getElementById('totalStudents').textContent = studentCount;
        document.getElementById('studentCount').textContent = studentCount;
        
        // Count teachers
        const teachersSnapshot = await db.collection('teachers').get();
        const teacherCount = teachersSnapshot.size;
        document.getElementById('totalTeachers').textContent = teacherCount;
        document.getElementById('teacherCount').textContent = teacherCount;
        
        // NEW: Count admin announcements
        await countAdminAnnouncements();
        
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// ============================================
// ANNOUNCEMENT COUNTING FUNCTIONS
// ============================================

// NEW: Count announcements for admin (admin sees ALL announcements)
async function countAdminAnnouncements() {
    try {
        // Get ALL announcements for admin
        const snapshot = await db.collection('announcements').get();
        const totalAnnouncements = snapshot.size;
        
        // Update sidebar count
        const sidebarCount = document.getElementById('announcementCount');
        if (sidebarCount) {
            sidebarCount.textContent = totalAnnouncements;
        }
        
        // Update dashboard statistics count
        const statsCount = document.getElementById('totalAnnouncements');
        if (statsCount) {
            statsCount.textContent = totalAnnouncements;
        }
        
        console.log(`Admin announcement count: ${totalAnnouncements}`);
        return totalAnnouncements;
        
    } catch (error) {
        console.error('Error counting admin announcements:', error);
        
        // Set to 0 on error
        const sidebarCount = document.getElementById('announcementCount');
        const statsCount = document.getElementById('totalAnnouncements');
        if (sidebarCount) sidebarCount.textContent = '0';
        if (statsCount) statsCount.textContent = '0';
        
        return 0;
    }
}

// ============================================
// ENROLLMENT TABLE MANAGEMENT
// ============================================

async function loadEnrollmentTable() {
    try {
        const enrollmentTableBody = document.getElementById('enrollmentTableBody');
        enrollmentTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Loading enrollment data...
                </td>
            </tr>
        `;
        
        // Get all students
        const studentsSnapshot = await db.collection('students')
            .orderBy('createdAt', 'desc')
            .get();
        
        // Group by academic year
        const enrollmentByYear = {};
        const currentYear = new Date().getFullYear();
        
        // Generate last 5 academic years
        for (let i = 0; i < 5; i++) {
            const year = currentYear - i;
            const academicYear = `${year}-${year + 1}`;
            enrollmentByYear[academicYear] = {
                added: 0,
                removed: 0,
                students: []
            };
        }
        
        // The first (oldest) year in the window is not year zero. Students
        // created before the window who are still with the school count
        // toward the population baseline of every year shown.
        const firstYear = currentYear - 4;
        let existingAtStart = 0;

        // Process each student
        studentsSnapshot.forEach(doc => {
            const student = doc.data();
            const createdAt = student.createdAt ? new Date(student.createdAt.seconds * 1000) : new Date();
            const year = createdAt.getFullYear();
            const academicYear = `${year}-${year + 1}`;
            
            if (enrollmentByYear[academicYear]) {
                enrollmentByYear[academicYear].added++;
                enrollmentByYear[academicYear].students.push(student);
            } else if (year < firstYear) {
                // Created before the window; counts toward the baseline unless
                // they were already removed before the window started.
                const removedYear = student.removedAt ? new Date(student.removedAt.seconds * 1000).getFullYear() : null;
                if (!removedYear || removedYear >= firstYear) {
                    existingAtStart++;
                }
            }
            
            // Check if student is removed (has removedAt field)
            if (student.removedAt) {
                const removedAt = new Date(student.removedAt.seconds * 1000);
                const removedYear = removedAt.getFullYear();
                const removedAcademicYear = `${removedYear}-${removedYear + 1}`;
                
                if (enrollmentByYear[removedAcademicYear]) {
                    enrollmentByYear[removedAcademicYear].removed++;
                }
            }
        });
        
        // Render table
        let tableHTML = '';
        let previousTotal = existingAtStart;
        
        // Sort years in descending order (most recent first)
        const sortedYears = Object.keys(enrollmentByYear).sort((a, b) => {
            return parseInt(b.split('-')[0]) - parseInt(a.split('-')[0]);
        });
        
        sortedYears.forEach(year => {
            const data = enrollmentByYear[year];
            const netChange = data.added - data.removed;
            const yearEndTotal = previousTotal + netChange;
            
            tableHTML += `
                <tr>
                    <td><strong>${year}</strong></td>
                    <td>
                        <span class="badge success">${data.added} added</span>
                    </td>
                    <td>
                        ${data.removed > 0 ? `<span class="badge danger">${data.removed} removed</span>` : '0'}
                    </td>
                    <td>
                        ${netChange >= 0 ? 
                            `<span class="badge success">+${netChange}</span>` : 
                            `<span class="badge danger">${netChange}</span>`}
                    </td>
                    <td><strong>${yearEndTotal}</strong></td>
                </tr>
            `;
            
            previousTotal = yearEndTotal;
        });
        
        enrollmentTableBody.innerHTML = tableHTML || `
            <tr>
                <td colspan="5" class="text-center">
                    <i class="fas fa-user-graduate"></i>
                    <p>No enrollment data available.</p>
                </td>
            </tr>
        `;
        
    } catch (error) {
        console.error('Error loading enrollment table:', error);
        document.getElementById('enrollmentTableBody').innerHTML = `
            <tr>
                <td colspan="5" class="text-center error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Error loading enrollment data.</p>
                </td>
            </tr>
        `;
    }
}

function refreshEnrollmentTable() {
    loadEnrollmentTable();
    showMessage('Enrollment data refreshed!', 'success');
}

// ============================================
// STUDENT MANAGEMENT
// ============================================

async function loadStudents() {
    try {
        const studentsTableBody = document.getElementById('studentsTableBody');
        studentsTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Loading students...
                </td>
            </tr>
        `;
        
        // Get filters
        const classFilter = document.getElementById('filterClass').value;
        const searchQuery = document.getElementById('searchStudents').value.toLowerCase();
        const statusFilterEl = document.getElementById('filterStudentStatus');
        const statusFilter = statusFilterEl ? statusFilterEl.value : 'active';
        
        // Query students
        let query = db.collection('students');
        
        // Apply class filter
        if (classFilter && classFilter !== 'all') {
            query = query.where('class', '==', classFilter);
        }
        
        const snapshot = await query.orderBy('createdAt', 'desc').get();
        
        students = [];
        snapshot.forEach(doc => {
            const studentData = doc.data();
            students.push({
                id: doc.id,
                ...studentData,
                displayClass: getClassDisplayName(studentData.class) // Add display class
            });
        });
        
        // Apply search filter
        if (searchQuery) {
            students = students.filter(student => 
                (student.firstName && student.firstName.toLowerCase().includes(searchQuery)) ||
                (student.lastName && student.lastName.toLowerCase().includes(searchQuery)) ||
                (student.studentId && student.studentId.toLowerCase().includes(searchQuery)) ||
                (student.parentPhone && student.parentPhone.includes(searchQuery))
            );
        }
        
        // Apply status filter (soft-deactivation)
        if (statusFilter === 'active') {
            students = students.filter(student => student.isActive !== false);
        } else if (statusFilter === 'inactive') {
            students = students.filter(student => student.isActive === false);
        }
        
        // Update counts
        document.getElementById('studentsTotal').textContent = students.length;
        document.getElementById('studentsShowing').textContent = Math.min(students.length, itemsPerPage);
        
        // Render students
        renderStudentsTable();
        
        // Update statistics
        loadStatistics();
        
    } catch (error) {
        console.error('Error loading students:', error);
        showMessage('Error loading students: ' + error.message, 'error');
    }
}

function renderStudentsTable() {
    const studentsTableBody = document.getElementById('studentsTableBody');
    const pagination = document.getElementById('studentsPagination');
    
    if (students.length === 0) {
        studentsTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    <i class="fas fa-user-graduate"></i>
                    <p>No students found.</p>
                    <button class="btn-outline btn-sm" onclick="showAddStudentModal()">
                        <i class="fas fa-user-plus"></i> Add First Student
                    </button>
                </td>
            </tr>
        `;
        pagination.innerHTML = '';
        return;
    }
    
    // Calculate pagination
    const totalPages = Math.ceil(students.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, students.length);
    const pageStudents = students.slice(startIndex, endIndex);
    
    // Render table rows
    let tableHTML = '';
    pageStudents.forEach((student, index) => {
        const fullName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || 'N/A';
        const studentId = student.studentId || student.id.substring(0, 8);
        const studentClass = student.displayClass || getClassDisplayName(student.class) || 'N/A';
        const gender = student.gender || 'N/A';
        const parentPhone = student.parentPhone || 'N/A';
        const dateAdded = student.createdAt ? 
            new Date(student.createdAt.seconds * 1000).toLocaleDateString() : 'N/A';
        const isInactive = student.isActive === false;
        
        tableHTML += `
            <tr class="${isInactive ? 'row-inactive' : ''}">
                <td><strong>${AppUtils.sanitizeInput(studentId)}</strong></td>
                <td>
                    ${AppUtils.sanitizeInput(fullName)}
                    ${isInactive ? '<span class="badge status-inactive">Inactive</span>' : ''}
                </td>
                <td><span class="badge">${AppUtils.sanitizeInput(studentClass)}</span></td>
                <td>${AppUtils.sanitizeInput(gender)}</td>
                <td>${AppUtils.sanitizeInput(parentPhone)}</td>
                <td>${dateAdded}</td>
                <td>
                    <button class="btn-outline btn-sm" onclick="editStudent('${student.id}')" title="View / Edit">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-outline btn-sm" onclick="editStudent('${student.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    ${isInactive
                        ? `<button class="btn-outline btn-sm" onclick="reactivateStudent('${student.id}')" title="Reactivate account">
                                <i class="fas fa-user-check"></i>
                            </button>`
                        : `<button class="btn-outline btn-sm btn-danger" onclick="deleteStudent('${student.id}')" title="Deactivate account">
                                <i class="fas fa-user-slash"></i>
                            </button>`}
                </td>
            </tr>
        `;
    });
    
    studentsTableBody.innerHTML = tableHTML;
    
    // Render pagination
    renderPagination(totalPages);
}

function renderPagination(totalPages) {
    const pagination = document.getElementById('studentsPagination');
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    paginationHTML += `
        <button onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-chevron-left"></i>
        </button>
    `;
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (
            i === 1 || 
            i === totalPages || 
            (i >= currentPage - 2 && i <= currentPage + 2)
        ) {
            paginationHTML += `
                <button onclick="changePage(${i})" ${currentPage === i ? 'class="active"' : ''}>
                    ${i}
                </button>
            `;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            paginationHTML += `<span>...</span>`;
        }
    }
    
    // Next button
    paginationHTML += `
        <button onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>
            <i class="fas fa-chevron-right"></i>
        </button>
    `;
    
    pagination.innerHTML = paginationHTML;
}

function changePage(page) {
    const totalPages = Math.ceil(students.length / itemsPerPage);
    if (page < 1 || page > totalPages) return;
    
    currentPage = page;
    document.getElementById('studentsShowing').textContent = 
        Math.min(students.length, page * itemsPerPage);
    renderStudentsTable();
    
    // Scroll to top of table
    document.querySelector('.data-table').scrollIntoView({ behavior: 'smooth' });
}

// ============================================
// TEACHER MANAGEMENT
// ============================================

async function loadTeachers() {
    try {
        const teachersTableBody = document.getElementById('teachersTableBody');
        teachersTableBody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Loading teachers...
                </td>
            </tr>
        `;
        
        // Get filters
        const classFilter = document.getElementById('filterTeacherClass').value;
        const searchQuery = document.getElementById('searchTeachers').value.toLowerCase();
        const statusFilterEl = document.getElementById('filterTeacherStatus');
        const statusFilter = statusFilterEl ? statusFilterEl.value : 'active';
        
        // Query teachers
        let query = db.collection('teachers');
        
        // Apply class filter
        if (classFilter && classFilter !== 'all') {
            query = query.where('assignedClasses', 'array-contains', classFilter);
        }
        
        const snapshot = await query.orderBy('createdAt', 'desc').get();
        
        teachers = [];
        snapshot.forEach(doc => {
            const teacherData = doc.data();
            teachers.push({
                id: doc.id,
                ...teacherData,
                // Format assigned classes for display
                displayClasses: teacherData.assignedClasses ? 
                    teacherData.assignedClasses.map(c => getClassDisplayName(c)).join(', ') : 'N/A'
            });
        });
        
        // Apply search filter
        if (searchQuery) {
            teachers = teachers.filter(teacher => 
                (teacher.firstName && teacher.firstName.toLowerCase().includes(searchQuery)) ||
                (teacher.lastName && teacher.lastName.toLowerCase().includes(searchQuery)) ||
                (teacher.fullName && teacher.fullName.toLowerCase().includes(searchQuery)) ||
                (teacher.email && teacher.email.toLowerCase().includes(searchQuery)) ||
                (teacher.phone && teacher.phone.includes(searchQuery)) ||
                (teacher.qualification && teacher.qualification.toLowerCase().includes(searchQuery)) ||
                (teacher.subjects && teacher.subjects.toLowerCase().includes(searchQuery))
            );
        }
        
        // Apply status filter (soft-deactivation)
        if (statusFilter === 'active') {
            teachers = teachers.filter(teacher => teacher.isActive !== false);
        } else if (statusFilter === 'inactive') {
            teachers = teachers.filter(teacher => teacher.isActive === false);
        }
        
        // Update counts
        document.getElementById('teachersTotal').textContent = teachers.length;
        document.getElementById('teachersShowing').textContent = Math.min(teachers.length, itemsPerPage);
        
        // Render teachers
        renderTeachersTable();
        
        // Update statistics
        loadStatistics();
        
    } catch (error) {
        console.error('Error loading teachers:', error);
        showMessage('Error loading teachers: ' + error.message, 'error');
    }
}

function renderTeachersTable() {
    const teachersTableBody = document.getElementById('teachersTableBody');
    const pagination = document.getElementById('teachersPagination');
    
    if (teachers.length === 0) {
        teachersTableBody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center">
                    <i class="fas fa-chalkboard-teacher"></i>
                    <p>No teachers found.</p>
                    <button class="btn-outline btn-sm" onclick="showCreateTeacherModal()">
                        <i class="fas fa-user-plus"></i> Add First Teacher
                    </button>
                </td>
            </tr>
        `;
        pagination.innerHTML = '';
        return;
    }
    
    // Calculate pagination
    const totalPages = Math.ceil(teachers.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, teachers.length);
    const pageTeachers = teachers.slice(startIndex, endIndex);
    
    // Render table rows
    let tableHTML = '';
    pageTeachers.forEach((teacher, index) => {
        const fullName = teacher.fullName || `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim() || 'N/A';
        const teacherId = teacher.teacherId || teacher.id.substring(0, 8);
        const gender = teacher.gender || 'N/A';
        const assignedClasses = teacher.displayClasses || 'N/A';
        const email = teacher.email || 'N/A';
        const phone = teacher.phone || 'N/A';
        const qualification = teacher.qualification || 'N/A';
        const subjects = teacher.subjects || 'N/A';
        const dateAdded = teacher.createdAt ? 
            new Date(teacher.createdAt.seconds * 1000).toLocaleDateString() : 'N/A';
        
        // Truncate assigned classes if too long
        const displayClasses = assignedClasses.length > 30 ? 
            assignedClasses.substring(0, 30) + '...' : assignedClasses;
        
        // Truncate subjects if too long
        const displaySubjects = subjects.length > 30 ? 
            subjects.substring(0, 30) + '...' : subjects;
        
        const isInactive = teacher.isActive === false;
        
        tableHTML += `
            <tr class="${isInactive ? 'row-inactive' : ''}">
                <td><strong>${AppUtils.sanitizeInput(teacherId)}</strong></td>
                <td>
                    ${AppUtils.sanitizeInput(fullName)}
                    ${isInactive ? '<span class="badge status-inactive">Inactive</span>' : ''}
                </td>
                <td>${AppUtils.sanitizeInput(gender)}</td>
                <td>${AppUtils.sanitizeInput(qualification)}</td>
                <td title="${AppUtils.sanitizeInput(subjects)}">${AppUtils.sanitizeInput(displaySubjects)}</td>
                <td title="${AppUtils.sanitizeInput(assignedClasses)}">${AppUtils.sanitizeInput(displayClasses)}</td>
                <td>${AppUtils.sanitizeInput(email)}</td>
                <td>${dateAdded}</td>
                <td>
                    <button class="btn-outline btn-sm" onclick="editTeacher('${teacher.id}')" title="View / Edit">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-outline btn-sm" onclick="editTeacher('${teacher.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    ${isInactive
                        ? `<button class="btn-outline btn-sm" onclick="reactivateTeacher('${teacher.id}')" title="Reactivate account">
                                <i class="fas fa-user-check"></i>
                            </button>`
                        : `<button class="btn-outline btn-sm btn-danger" onclick="deleteTeacher('${teacher.id}')" title="Deactivate account">
                                <i class="fas fa-user-slash"></i>
                            </button>`}
                </td>
            </tr>
        `;
    });
    
    teachersTableBody.innerHTML = tableHTML;
    
    // Update teachers table headers to include new columns
    const teachersTableHead = document.querySelector('#teachersTableBody').closest('table').querySelector('thead');
    if (teachersTableHead && !document.getElementById('qualificationHeader')) {
        teachersTableHead.innerHTML = `
            <tr>
                <th>Teacher ID</th>
                <th>Name</th>
                <th>Gender</th>
                <th>Qualification</th>
                <th>Subjects</th>
                <th>Assigned Classes</th>
                <th>Email</th>
                <th>Date Added</th>
                <th>Actions</th>
            </tr>
        `;
    }
    
    // Render teacher pagination
    renderTeacherPagination(totalPages);
}

function renderTeacherPagination(totalPages) {
    const pagination = document.getElementById('teachersPagination');
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    paginationHTML += `
        <button onclick="changeTeacherPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-chevron-left"></i>
        </button>
    `;
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (
            i === 1 || 
            i === totalPages || 
            (i >= currentPage - 2 && i <= currentPage + 2)
        ) {
            paginationHTML += `
                <button onclick="changeTeacherPage(${i})" ${currentPage === i ? 'class="active"' : ''}>
                    ${i}
                </button>
            `;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            paginationHTML += `<span>...</span>`;
        }
    }
    
    // Next button
    paginationHTML += `
        <button onclick="changeTeacherPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>
            <i class="fas fa-chevron-right"></i>
        </button>
    `;
    
    pagination.innerHTML = paginationHTML;
}

function changeTeacherPage(page) {
    const totalPages = Math.ceil(teachers.length / itemsPerPage);
    if (page < 1 || page > totalPages) return;
    
    currentPage = page;
    document.getElementById('teachersShowing').textContent = 
        Math.min(teachers.length, page * itemsPerPage);
    renderTeachersTable();
    
    // Scroll to top of table
    document.querySelector('.data-table').scrollIntoView({ behavior: 'smooth' });
}

// ============================================
// TEACHER CREATION (NEW MODAL) - UPDATED WITH QUALIFICATION AND SUBJECTS
// ============================================

function populateTeacherFormSelects() {
    // Populate qualification dropdown
    const qualificationSelect = document.getElementById('teacherQualification');
    if (qualificationSelect) {
        qualificationSelect.innerHTML = '<option value="">Select Qualification *</option>';
        qualificationOptions.forEach(qual => {
            qualificationSelect.innerHTML += `<option value="${qual}">${qual}</option>`;
        });
    }
    
    // Populate subjects dropdown
    const subjectsSelect = document.getElementById('teacherSubjects');
    if (subjectsSelect) {
        subjectsSelect.innerHTML = '<option value="">Select Subject *</option>';
        subjectOptions.forEach(subject => {
            subjectsSelect.innerHTML += `<option value="${subject}">${subject}</option>`;
        });
    }
    
    // Populate class dropdown with new structure
    const classSelect = document.getElementById('teacherAssignedClasses');
    if (classSelect) {
        classSelect.innerHTML = '<option value="">Select Class *</option>';
        classLevels.forEach(level => {
            classSelect.innerHTML += `<option value="${level.value}">${level.label}</option>`;
        });
    }
}

function showCreateTeacherModal() {
    console.log('Opening create teacher modal');
    
    editingTeacherId = null;
    
    // Reset form
    const form = document.getElementById('createTeacherForm');
    if (form) {
        form.reset();
    }
    
    const modalTitle = document.querySelector('#createTeacherModal .modal-header h2');
    if (modalTitle) modalTitle.textContent = 'Add New Teacher';
    
    // Password required when creating a new teacher
    const passField = document.getElementById('teacherPassword');
    if (passField) {
        passField.required = true;
        passField.placeholder = 'Password for login';
    }
    const passLabel = document.querySelector('#createTeacherModal label[for="teacherPassword"]');
    if (passLabel) passLabel.textContent = 'Password *';
    document.getElementById('teacherEmail').readOnly = false;
    
    populateTeacherFormSelects();
    
    // Show modal
    document.getElementById('createTeacherModal').style.display = 'flex';
    
    // Small delay to ensure form is ready, then focus on first field
    setTimeout(() => {
        const firstNameField = document.getElementById('teacherFirstName');
        if (firstNameField) {
            firstNameField.focus();
        }
    }, 50);
}

async function editTeacher(teacherId) {
    let teacher = teachers.find(t => t && t.id === teacherId);
    try {
        if (!teacher) {
            const doc = await db.collection('teachers').doc(teacherId).get();
            if (doc.exists) teacher = { id: doc.id, ...doc.data() };
        }
    } catch (error) {
        console.error('Error fetching teacher:', error);
    }
    
    if (!teacher) {
        showMessage('Teacher not found.', 'error');
        return;
    }
    
    editingTeacherId = teacherId;
    document.getElementById('createTeacherForm').reset();
    populateTeacherFormSelects();
    
    const modalTitle = document.querySelector('#createTeacherModal .modal-header h2');
    if (modalTitle) modalTitle.textContent = 'Edit Teacher';
    
    // Password optional when editing
    const passField = document.getElementById('teacherPassword');
    if (passField) {
        passField.required = false;
        passField.placeholder = 'Leave blank to keep current password';
        passField.value = '';
    }
    const passLabel = document.querySelector('#createTeacherModal label[for="teacherPassword"]');
    if (passLabel) passLabel.textContent = 'New Password (leave blank to keep current)';
    
    // Email must stay in sync with the auth account, so it is read-only when editing
    document.getElementById('teacherEmail').readOnly = true;
    
    const fullNameValue = String(teacher.fullName || `${teacher.firstName || ''} ${teacher.lastName || ''}`).trim();
    const nameParts = fullNameValue.split(' ');
    const firstNameValue = teacher.firstName || nameParts[0] || '';
    const lastNameValue = teacher.lastName || nameParts.slice(1).join(' ') || '';
    
    document.getElementById('teacherFirstName').value = firstNameValue;
    document.getElementById('teacherLastName').value = lastNameValue;
    document.getElementById('teacherGender').value = teacher.gender || '';
    if (teacher.qualification) document.getElementById('teacherQualification').value = teacher.qualification;
    if (teacher.subjects) document.getElementById('teacherSubjects').value = teacher.subjects;
    if (teacher.assignedClasses && teacher.assignedClasses.length) {
        document.getElementById('teacherAssignedClasses').value = teacher.assignedClasses[0];
    }
    document.getElementById('teacherEmail').value = teacher.email || '';
    document.getElementById('teacherPhone').value = teacher.phone || '';
    document.getElementById('teacherAddress').value = teacher.address || '';
    
    // Show modal
    document.getElementById('createTeacherModal').style.display = 'flex';
}

async function saveNewTeacher() {
    console.log('=== SAVE NEW TEACHER FUNCTION CALLED ===');
    
    try {
        // Show loading
        document.getElementById('loadingOverlay').style.display = 'flex';
        
        // Get form values
        const firstName = document.getElementById('teacherFirstName').value.trim();
        const lastName = document.getElementById('teacherLastName').value.trim();
        const gender = document.getElementById('teacherGender').value;
        const assignedClass = document.getElementById('teacherAssignedClasses').value;
        const email = document.getElementById('teacherEmail').value.trim();
        const password = document.getElementById('teacherPassword').value;
        const phone = document.getElementById('teacherPhone').value.trim();
        const qualification = document.getElementById('teacherQualification').value;
        const subjects = document.getElementById('teacherSubjects').value;
        
        console.log('Form values:');
        console.log('- First Name:', firstName);
        console.log('- Last Name:', lastName);
        console.log('- Gender:', gender);
        console.log('- Class:', assignedClass);
        console.log('- Email:', email);
        console.log('- Password length:', password.length);
        console.log('- Phone:', phone);
        console.log('- Qualification:', qualification);
        console.log('- Subjects:', subjects);
        
        // Check if all required fields are filled (password not required when editing)
        if (!firstName || !lastName || !gender || !assignedClass || !email || !phone || !qualification || !subjects || (!editingTeacherId && !password)) {
            console.log('ERROR: Missing required fields');
            document.getElementById('loadingOverlay').style.display = 'none';
            showMessage('Please fill in all required fields (*).', 'error');
            return;
        }
        
        // Check password length (only when a password is provided)
        if (password && password.length < 6) {
            document.getElementById('loadingOverlay').style.display = 'none';
            showMessage('Password must be at least 6 characters.', 'error');
            return;
        }
        
        // EDIT MODE: update existing teacher record (no auth creation)
        if (editingTeacherId) {
            const fullName = firstName + ' ' + lastName;
            const address = document.getElementById('teacherAddress') ? document.getElementById('teacherAddress').value.trim() : '';
            
            await db.collection('teachers').doc(editingTeacherId).update({
                firstName: firstName,
                lastName: lastName,
                fullName: fullName,
                gender: gender,
                assignedClasses: [assignedClass],
                qualification: qualification,
                subjects: subjects,
                phone: phone,
                address: address,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            // Keep the users record in sync where it exists
            try {
                await db.collection('users').doc(editingTeacherId).update({
                    name: fullName,
                    phone: phone,
                    gender: gender,
                    assignedClasses: [assignedClass]
                });
            } catch (error) {
                console.warn('Could not sync users record:', error.message);
            }
            
            // Optional password change via reset email (client SDK cannot
            // update another user's password directly)
            if (password && email) {
                await auth.sendPasswordResetEmail(email);
            }
            
            document.getElementById('loadingOverlay').style.display = 'none';
            document.getElementById('createTeacherModal').style.display = 'none';
            editingTeacherId = null;
            showMessage(`Teacher ${fullName} updated successfully.`, 'success');
            loadTeachers();
            return;
        }
        
        console.log('Creating teacher account...');
        
        // Create the teacher account
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        console.log('Teacher account created with ID:', user.uid);
        
        // Generate teacher ID
        const teacherId = 'TCH' + new Date().getTime().toString().slice(-6);
        const fullName = firstName + ' ' + lastName;
        
        // Prepare teacher data with qualification and subjects
        const teacherData = {
            firstName: firstName,
            lastName: lastName,
            fullName: fullName,
            gender: gender,
            assignedClasses: [assignedClass], // Single class as array
            email: email,
            phone: phone,
            qualification: qualification,
            subjects: subjects, // Single subject from dropdown
            teacherId: teacherId,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            createdBy: currentUser.uid,
            isActive: true,
            passwordSet: true
        };
        
        // Save to teachers collection
        await db.collection('teachers').doc(user.uid).set(teacherData);
        
        // Save to users collection
        await db.collection('users').doc(user.uid).set({
            email: email,
            role: 'teacher',
            name: fullName,
            phone: phone,
            gender: gender,
            assignedClasses: [assignedClass],
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            createdBy: currentUser.uid,
            passwordSet: true
        });
        
        // Note: createUserWithEmailAndPassword replaces the current session
        // with the newly created teacher, so return to the login page. The
        // admin signs back in and gives the teacher their password.

        // Hide loading
        document.getElementById('loadingOverlay').style.display = 'none';

        // Close modal
        document.getElementById('createTeacherModal').style.display = 'none';

        await sendCreationResetEmail(email);
        await finalizeUserCreation(`Teacher ${fullName} created successfully! Please sign in again to continue.`);

    } catch (error) {
        // Hide loading
        document.getElementById('loadingOverlay').style.display = 'none';
        
        console.error('Error creating teacher:', error);
        
        // Show error message
        let errorMessage = 'Error creating teacher. ';
        if (error.code === 'auth/email-already-in-use') {
            errorMessage = 'This email is already registered.';
        } else if (error.code === 'auth/invalid-email') {
            errorMessage = 'Invalid email address.';
        } else if (error.code === 'auth/weak-password') {
            errorMessage = 'Password is too weak (minimum 6 characters).';
        } else if (error.code === 'auth/operation-not-allowed') {
            errorMessage = 'User creation is disabled. Contact administrator.';
        } else if (error.code === 'auth/network-request-failed') {
            errorMessage = 'Network error. Please check your connection.';
        } else {
            errorMessage += error.message;
        }
        
        showMessage(errorMessage, 'error');
    }
}

// ============================================
// REST OF THE FUNCTIONS (Updated with new class structure)
// ============================================

// ============================================
// USER CREATION WITH PASSWORD
// ============================================

async function createNewUser() {
    try {
        showLoading();
        
        const email = document.getElementById('userEmail').value.trim();
        const role = document.getElementById('userRole').value;
        const name = document.getElementById('userName').value.trim();
        const phone = document.getElementById('userPhone').value.trim();
        const password = document.getElementById('userPassword').value;
        
        // Basic validation
        if (!email || !role || !password) {
            showMessage('Email, role and password are required.', 'error');
            hideLoading();
            return;
        }
        
        if (password.length < 6) {
            showMessage('Password must be at least 6 characters.', 'error');
            hideLoading();
            return;
        }
        
        // Get role-specific data
        let additionalData = {};
        if (role === 'student') {
            const gender = document.getElementById('studentGender').value;
            const dob = document.getElementById('studentDOB').value;
            const studentClass = document.getElementById('studentClass').value;
            
            if (!gender || !dob || !studentClass) {
                showMessage('Gender, date of birth, and class are required for students.', 'error');
                hideLoading();
                return;
            }
            
            additionalData = {
                gender: gender,
                dateOfBirth: dob,
                class: studentClass
            };
            
        } else if (role === 'teacher') {
            const gender = document.getElementById('teacherGenderUser').value;
            const assignedClass = document.getElementById('teacherAssignedClass').value; // SINGLE CLASS
            
            additionalData = {
                gender: gender || '',
                assignedClasses: assignedClass ? [assignedClass] : [] // STORE AS ARRAY WITH ONE ITEM
            };
        }
        
        // Create user in Firebase Authentication
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        // Prepare user data for Firestore
        const userData = {
            email: email,
            role: role,
            name: name || '',
            phone: phone || '',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            createdBy: currentUser.uid,
            passwordSet: true
        };
        
        // Add role-specific data
        if (role === 'student') {
            userData.gender = additionalData.gender;
            userData.dateOfBirth = additionalData.dateOfBirth;
            userData.class = additionalData.class;
            
            // Create a student record
            await db.collection('students').doc(user.uid).set({
                firstName: name.split(' ')[0] || '',
                lastName: name.split(' ').slice(1).join(' ') || '',
                fullName: name || '',
                email: email,
                gender: additionalData.gender,
                dateOfBirth: additionalData.dateOfBirth,
                class: additionalData.class,
                parentPhone: phone || '',
                address: '',
                studentId: `STU${Date.now().toString().substr(-6)}`,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                createdBy: currentUser.uid,
                isActive: true,
                passwordSet: true
            });
            
        } else if (role === 'teacher') {
            userData.gender = additionalData.gender;
            userData.assignedClasses = additionalData.assignedClasses;
            
            await db.collection('teachers').doc(user.uid).set({
                firstName: name.split(' ')[0] || '',
                lastName: name.split(' ').slice(1).join(' ') || '',
                fullName: name || '',
                name: name || '',
                email: email,
                gender: additionalData.gender || '',
                assignedClasses: additionalData.assignedClasses,
                phone: phone || '',
                qualification: '',
                subjects: '',
                teacherId: `TCH${Date.now().toString().substr(-6)}`,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                isActive: true,
                passwordSet: true
            });
        } else if (role === 'admin') {
            userData.isSuperAdmin = false;
        }
        
        // Save user data to Firestore
        await db.collection('users').doc(user.uid).set(userData);
        
        // Note: createUserWithEmailAndPassword replaces the current session
        // with the newly created user, so return to the login page. The admin
        // signs back in and gives the new user their password.
        hideLoading();
        closeModal('createUserModal');

        await sendCreationResetEmail(email);
        await finalizeUserCreation(`User ${email} created successfully! Please sign in again to continue.`);

    } catch (error) {
        hideLoading();
        console.error('Error creating user:', error);
        
        let errorMessage = 'Failed to create user. ';
        if (error.code === 'auth/email-already-in-use') {
            errorMessage = 'This email is already registered.';
        } else if (error.code === 'auth/invalid-email') {
            errorMessage = 'Invalid email address.';
        } else if (error.code === 'auth/weak-password') {
            errorMessage = 'Password is too weak. Use at least 6 characters with letters and numbers.';
        } else {
            errorMessage += error.message;
        }
        
        showMessage(errorMessage, 'error');
    }
}

// ============================================
// STUDENT CREATION (NEW MODAL)
// ============================================

function showAddStudentModal() {
    editingStudentId = null;
    // Reset form
    document.getElementById('addStudentForm').reset();
    
    const modalTitle = document.querySelector('#addStudentModal .modal-header h2');
    if (modalTitle) modalTitle.textContent = 'Add New Student';
    
    // Password required when creating a new student
    const passField = document.getElementById('studentPassword');
    if (passField) {
        passField.required = true;
        passField.placeholder = 'Password for login';
    }
    const passLabel = document.querySelector('#addStudentModal label[for="studentPassword"]');
    if (passLabel) passLabel.textContent = 'Password *';
    document.getElementById('studentEmail').readOnly = false;
    document.getElementById('studentEmail').required = false;
    
    // Set default date (10 years ago for typical student)
    const today = new Date();
    const tenYearsAgo = new Date(today.getFullYear() - 10, today.getMonth(), today.getDate());
    document.getElementById('newStudentDOB').value = tenYearsAgo.toISOString().split('T')[0];
    
    // Populate class dropdown with new structure
    const classSelect = document.getElementById('newStudentClass');
    if (classSelect) {
        classSelect.innerHTML = '<option value="">Select Class *</option>';
        classLevels.forEach(level => {
            classSelect.innerHTML += `<option value="${level.value}">${level.label}</option>`;
        });
    }
    
    // Show modal
    document.getElementById('addStudentModal').style.display = 'flex';
}

async function editStudent(studentId) {
    let student = students.find(s => s && s.id === studentId);
    try {
        if (!student) {
            const doc = await db.collection('students').doc(studentId).get();
            if (doc.exists) student = { id: doc.id, ...doc.data() };
        }
    } catch (error) {
        console.error('Error fetching student:', error);
    }
    
    if (!student) {
        showMessage('Student not found.', 'error');
        return;
    }
    
    editingStudentId = studentId;
    document.getElementById('addStudentForm').reset();
    
    const modalTitle = document.querySelector('#addStudentModal .modal-header h2');
    if (modalTitle) modalTitle.textContent = 'Edit Student';
    
    // Password optional when editing
    const passField = document.getElementById('studentPassword');
    if (passField) {
        passField.required = false;
        passField.placeholder = 'Leave blank to keep current password';
        passField.value = '';
    }
    const passLabel = document.querySelector('#addStudentModal label[for="studentPassword"]');
    if (passLabel) passLabel.textContent = 'New Password (leave blank to keep current)';
    
    // Email must stay in sync with the auth account, so it is read-only when editing
    document.getElementById('studentEmail').readOnly = true;
    document.getElementById('studentEmail').required = false;
    
    // Populate class dropdown with new structure, then select the student's class
    const classSelect = document.getElementById('newStudentClass');
    if (classSelect) {
        classSelect.innerHTML = '<option value="">Select Class *</option>';
        classLevels.forEach(level => {
            classSelect.innerHTML += `<option value="${level.value}">${level.label}</option>`;
        });
        classSelect.value = student.class || '';
    }
    
    const fullNameValue = String(student.fullName || `${student.firstName || ''} ${student.lastName || ''}`).trim();
    const nameParts = fullNameValue.split(' ');
    const firstNameValue = student.firstName || nameParts[0] || '';
    const lastNameValue = student.lastName || nameParts.slice(1).join(' ') || '';
    
    document.getElementById('studentFirstName').value = firstNameValue;
    document.getElementById('studentLastName').value = lastNameValue;
    document.getElementById('newStudentGender').value = student.gender || '';
    if (student.dateOfBirth) document.getElementById('newStudentDOB').value = student.dateOfBirth;
    document.getElementById('studentEmail').value = student.email || '';
    document.getElementById('studentParentPhone').value = student.parentPhone || '';
    document.getElementById('studentAddress').value = student.address || '';
    
    // Show modal
    document.getElementById('addStudentModal').style.display = 'flex';
}

async function saveNewStudent() {
    try {
        showLoading();
        
        const firstName = document.getElementById('studentFirstName').value.trim();
        const lastName = document.getElementById('studentLastName').value.trim();
        const gender = document.getElementById('newStudentGender').value;
        const dob = document.getElementById('newStudentDOB').value;
        const studentClass = document.getElementById('newStudentClass').value;
        const email = document.getElementById('studentEmail').value.trim();
        const password = document.getElementById('studentPassword').value;
        const parentPhone = document.getElementById('studentParentPhone').value.trim();
        const address = document.getElementById('studentAddress').value.trim();
        
        // Validation
        if (!firstName || !lastName || !gender || !dob || !studentClass || !parentPhone) {
            showMessage('Please fill in all required fields (*).', 'error');
            hideLoading();
            return;
        }
        
        // EDIT MODE: update existing student record (no auth creation)
        if (editingStudentId) {
            const fullName = `${firstName} ${lastName}`;
            
            if (password && password.length < 6) {
                showMessage('New password must be at least 6 characters.', 'error');
                hideLoading();
                return;
            }
            
            await db.collection('students').doc(editingStudentId).update({
                firstName: firstName,
                lastName: lastName,
                fullName: fullName,
                gender: gender,
                dateOfBirth: dob,
                class: studentClass,
                parentPhone: parentPhone,
                address: address || '',
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            // Keep the users record in sync where it exists
            try {
                await db.collection('users').doc(editingStudentId).update({
                    name: fullName,
                    gender: gender,
                    class: studentClass,
                    phone: parentPhone
                });
            } catch (error) {
                console.warn('Could not sync users record:', error.message);
            }
            
            // Optional password change via reset email (client SDK cannot
            // update another user's password directly)
            if (password && email) {
                await auth.sendPasswordResetEmail(email);
            }
            
            hideLoading();
            closeModal('addStudentModal');
            editingStudentId = null;
            showMessage(`Student ${fullName} updated successfully.`, 'success');
            loadStudents();
            return;
        }
        
        if (password.length < 6) {
            showMessage('Password must be at least 6 characters.', 'error');
            hideLoading();
            return;
        }
        
        // Use email if provided, otherwise generate one
        const studentEmail = email || `${firstName.toLowerCase()}.${lastName.toLowerCase()}@yawacademy.edu.gh`;
        
        // Create student auth account
        const userCredential = await auth.createUserWithEmailAndPassword(studentEmail, password);
        const user = userCredential.user;
        
        // Generate student ID
        const studentId = `STU${Date.now().toString().substr(-6)}`;
        
        // Save student data to Firestore
        await db.collection('students').doc(user.uid).set({
            firstName: firstName,
            lastName: lastName,
            fullName: `${firstName} ${lastName}`,
            gender: gender,
            dateOfBirth: dob,
            class: studentClass,
            email: studentEmail,
            parentPhone: parentPhone,
            address: address || '',
            studentId: studentId,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            createdBy: currentUser.uid,
            passwordSet: true
        });
        
        // Save to users collection
        await db.collection('users').doc(user.uid).set({
            email: studentEmail,
            role: 'student',
            name: `${firstName} ${lastName}`,
            phone: parentPhone,
            gender: gender,
            class: studentClass,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            createdBy: currentUser.uid,
            passwordSet: true
        });
        
        // Student created successfully
        hideLoading();
        closeModal('addStudentModal');

        await sendCreationResetEmail(studentEmail);
        await finalizeUserCreation(`Student ${firstName} ${lastName} created successfully! Please sign in again to continue.`);

    } catch (error) {
        hideLoading();
        console.error('Error saving student:', error);
        
        let errorMessage = 'Failed to create student. ';
        if (error.code === 'auth/email-already-in-use') {
            errorMessage = 'This email is already registered.';
        } else if (error.code === 'auth/invalid-email') {
            errorMessage = 'Invalid email address.';
        } else if (error.code === 'auth/weak-password') {
            errorMessage = 'Password is too weak.';
        } else {
            errorMessage += error.message;
        }
        
        showMessage(errorMessage, 'error');
    }
}

// ============================================
// MODAL FUNCTIONS
// ============================================

function showCreateUserModal() {
    document.getElementById('createUserModal').style.display = 'flex';
    
    // Reset form
    document.getElementById('createUserForm').reset();
    
    // Populate class dropdowns with new structure
    const studentClassSelect = document.getElementById('studentClass');
    const teacherClassSelect = document.getElementById('teacherAssignedClass');
    
    if (studentClassSelect) {
        studentClassSelect.innerHTML = '<option value="">Select Class *</option>';
        classLevels.forEach(level => {
            studentClassSelect.innerHTML += `<option value="${level.value}">${level.label}</option>`;
        });
    }
    
    if (teacherClassSelect) {
        teacherClassSelect.innerHTML = '<option value="">Select Class</option>';
        classLevels.forEach(level => {
            teacherClassSelect.innerHTML += `<option value="${level.value}">${level.label}</option>`;
        });
    }
    
    // Show/hide role-specific fields
    document.getElementById('userRole').addEventListener('change', function() {
        const studentFields = document.getElementById('studentFields');
        const teacherFields = document.getElementById('teacherFields');
        
        studentFields.style.display = 'none';
        teacherFields.style.display = 'none';
        
        if (this.value === 'student') {
            studentFields.style.display = 'block';
        } else if (this.value === 'teacher') {
            teacherFields.style.display = 'block';
        }
    });
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// ============================================
// SECTION NAVIGATION
// ============================================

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
    
    // Load section data if needed
    if (sectionId === 'students' && students.length === 0) {
        loadStudents();
    }
    if (sectionId === 'teachers' && teachers.length === 0) {
        loadTeachers();
    }
}

// ============================================
// EVENT LISTENERS SETUP
// ============================================

function setupEventListeners() {
    // Sidebar navigation
    document.querySelectorAll('.sidebar-nav a[data-section]').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('data-section');
            showSection(section);
        });
    });
    
    // Student filters
    document.getElementById('filterClass').addEventListener('change', loadStudents);
    document.getElementById('searchStudents').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
            loadStudents();
        }
    });
    const studentStatusFilter = document.getElementById('filterStudentStatus');
    if (studentStatusFilter) {
        studentStatusFilter.addEventListener('change', loadStudents);
    }
    
    // Teacher filters
    document.getElementById('filterTeacherClass').addEventListener('change', loadTeachers);
    document.getElementById('searchTeachers').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
            loadTeachers();
        }
    });
    const teacherStatusFilter = document.getElementById('filterTeacherStatus');
    if (teacherStatusFilter) {
        teacherStatusFilter.addEventListener('change', loadTeachers);
    }
    
    // Close modal when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
    
    // Role-specific field visibility
    const roleSelect = document.getElementById('userRole');
    if (roleSelect) {
        roleSelect.addEventListener('change', function() {
            const studentFields = document.getElementById('studentFields');
            const teacherFields = document.getElementById('teacherFields');
            
            studentFields.style.display = 'none';
            teacherFields.style.display = 'none';
            
            if (this.value === 'student') {
                studentFields.style.display = 'block';
            } else if (this.value === 'teacher') {
                teacherFields.style.display = 'block';
            }
        });
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function showLoading() {
    document.getElementById('loadingOverlay').style.display = 'flex';
}

function hideLoading() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

// Best-effort password reset email so new users can choose their own password.
async function sendCreationResetEmail(email) {
    try {
        if (email && email.includes('@') && !email.toLowerCase().endsWith('@yawacademy.edu.gh')) {
            await auth.sendPasswordResetEmail(email);
        }
    } catch (error) {
        console.warn('Could not send password reset email:', error.message);
    }
}

// The Firebase client SDK replaces the current session with the newly created
// user when an account is created, so return to the login page and let the
// admin sign back in.
async function finalizeUserCreation(message) {
    try {
        await auth.signOut();
    } catch (error) {
        console.warn('Sign out after account creation failed:', error.message);
    }
    try {
        sessionStorage.setItem('loginFlash', message);
    } catch (error) { /* ignore */ }
    window.location.href = 'login.html';
}

function viewStudent(studentId) {
    editStudent(studentId);
}

function viewTeacher(teacherId) {
    editTeacher(teacherId);
}

// Soft deactivation: keep all records and result history, block login.
async function deleteStudent(studentId) {
    const student = students.find(s => s && s.id === studentId);
    const studentName = student ? (student.fullName || `${student.firstName || ''} ${student.lastName || ''}`.trim() || studentId) : studentId;
    const ok = await AppUtils.confirm(
        `${studentName} will no longer be able to log in, but all academic records and results will be kept.`,
        'Deactivate student',
        'Deactivate'
    );
    if (!ok) return;
    try {
        await db.collection('students').doc(studentId).update({
            isActive: false,
            deactivatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        showMessage(`Student ${AppUtils.sanitizeInput(studentName)} deactivated.`, 'success');
    } catch (error) {
        console.error('Error deactivating student:', error);
        showMessage('Error deactivating student: ' + error.message, 'error');
    }
    loadStudents();
}

async function reactivateStudent(studentId) {
    try {
        await db.collection('students').doc(studentId).update({
            isActive: true,
            deactivatedAt: firebase.firestore.FieldValue.delete()
        });
        showMessage('Student account reactivated.', 'success');
    } catch (error) {
        console.error('Error reactivating student:', error);
        showMessage('Error reactivating student: ' + error.message, 'error');
    }
    loadStudents();
}

// Soft deactivation: keep all records and result history, block login.
async function deleteTeacher(teacherId) {
    const teacher = teachers.find(t => t && t.id === teacherId);
    const teacherName = teacher ? (teacher.fullName || `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim() || teacherId) : teacherId;
    const ok = await AppUtils.confirm(
        `${teacherName} will no longer be able to log in, but all academic records and results will be kept.`,
        'Deactivate teacher',
        'Deactivate'
    );
    if (!ok) return;
    try {
        await db.collection('teachers').doc(teacherId).update({
            isActive: false,
            deactivatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        showMessage(`Teacher ${AppUtils.sanitizeInput(teacherName)} deactivated.`, 'success');
    } catch (error) {
        console.error('Error deactivating teacher:', error);
        showMessage('Error deactivating teacher: ' + error.message, 'error');
    }
    loadTeachers();
}

async function reactivateTeacher(teacherId) {
    try {
        await db.collection('teachers').doc(teacherId).update({
            isActive: true,
            deactivatedAt: firebase.firestore.FieldValue.delete()
        });
        showMessage('Teacher account reactivated.', 'success');
    } catch (error) {
        console.error('Error reactivating teacher:', error);
        showMessage('Error reactivating teacher: ' + error.message, 'error');
    }
    loadTeachers();
}

function generateReport() {
    showMessage('Report generation feature coming soon.', 'info');
}

// ============================================
// EXPORT FUNCTIONS
// ============================================

window.showSection = showSection;
window.showCreateUserModal = showCreateUserModal;
window.showAddStudentModal = showAddStudentModal;
window.showCreateTeacherModal = showCreateTeacherModal;
window.closeModal = closeModal;
window.createNewUser = createNewUser;
window.saveNewStudent = saveNewStudent;
window.saveNewTeacher = saveNewTeacher;
window.logoutUser = logoutUser;
window.loadStudents = loadStudents;
window.loadTeachers = loadTeachers;
window.changePage = changePage;
window.changeTeacherPage = changeTeacherPage;
window.viewStudent = viewStudent;
window.editStudent = editStudent;
window.deleteStudent = deleteStudent;
window.reactivateStudent = reactivateStudent;
window.viewTeacher = viewTeacher;
window.editTeacher = editTeacher;
window.deleteTeacher = deleteTeacher;
window.reactivateTeacher = reactivateTeacher;
window.generateReport = generateReport;
window.refreshEnrollmentTable = refreshEnrollmentTable;

// NEW: Export announcement function
window.countAdminAnnouncements = countAdminAnnouncements;