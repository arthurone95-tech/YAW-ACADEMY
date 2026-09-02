// ============================================
// ANNOUNCEMENTS SYSTEM - SIMPLIFIED VERSION
// ============================================

console.log("Announcements system loaded");

// ============================================
// ADMIN FUNCTIONS
// ============================================

function showCreateAnnouncementModal() {
    console.log("Opening create announcement modal");
    
    // Clear form
    document.getElementById('announcementTitle').value = '';
    document.getElementById('announcementMessage').value = '';
    document.getElementById('announcementAudience').value = 'public';
    document.getElementById('announcementCategory').value = 'General';
    
    // Open modal
    document.getElementById('createAnnouncementModal').style.display = 'flex';
}

async function createAnnouncement() {
    console.log("Creating new announcement");
    
    // Get form values
    const title = document.getElementById('announcementTitle').value.trim();
    const message = document.getElementById('announcementMessage').value.trim();
    const audience = document.getElementById('announcementAudience').value;
    const category = document.getElementById('announcementCategory').value;
    
    // Validate
    if (!title || !message) {
        AppUtils.showToast('Missing information', 'Please fill in both title and message', 'warning');
        return;
    }
    
    try {
        // Show loading
        document.getElementById('loading').style.display = 'flex';
        
        // Get current user
        const user = auth.currentUser;
        if (!user) {
            throw new Error("You must be logged in");
        }
        
        // Get admin name
        let adminName = "Administrator";
        try {
            const userDoc = await db.collection('users').doc(user.uid).get();
            if (userDoc.exists) {
                const userData = userDoc.data();
                adminName = userData.name || userData.fullName || userData.email || "Administrator";
            }
        } catch (error) {
            console.warn("Could not fetch admin name:", error);
        }
        
        // Create announcement data
        const announcementData = {
            title: title,
            message: message,
            audience: audience,
            category: category,
            author: adminName,
            authorId: user.uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        console.log("Saving to Firestore:", announcementData);
        
        // Save to Firestore
        await db.collection("announcements").add(announcementData);
        
        console.log("Announcement created successfully!");
        AppUtils.showToast('Announcement created', 'Your announcement has been published.', 'success');
        
        // Close modal
        document.getElementById('createAnnouncementModal').style.display = 'none';
        
        // Clear form
        document.getElementById('announcementTitle').value = '';
        document.getElementById('announcementMessage').value = '';
        
        // Reload announcements
        if (typeof loadAdminAnnouncements === 'function') {
            loadAdminAnnouncements();
        }
        
        // NEW: Update announcement counts on all dashboards
        if (typeof countAdminAnnouncements === 'function') {
            countAdminAnnouncements();
        }
        // Note: Teacher and student counts will update when they reload their dashboards
        
    } catch (error) {
        AppUtils.handleError(error, 'Creating announcement');
    } finally {
        // Hide loading
        document.getElementById('loading').style.display = 'none';
    }
}

async function deleteAnnouncement(announcementId) {
    const ok = await AppUtils.confirm(
        'This will permanently remove the announcement. This cannot be undone.',
        'Delete announcement',
        'Delete'
    );
    if (!ok) return;
    
    try {
        await db.collection("announcements").doc(announcementId).delete();
        AppUtils.showToast('Announcement deleted', 'The announcement has been removed.', 'success');
        
        // Reload
        if (typeof loadAdminAnnouncements === 'function') {
            loadAdminAnnouncements();
        }
        
        // NEW: Update announcement counts on all dashboards
        if (typeof countAdminAnnouncements === 'function') {
            countAdminAnnouncements();
        }
        
    } catch (error) {
        AppUtils.handleError(error, 'Deleting announcement');
    }
}

// ============================================
// LOAD ANNOUNCEMENTS - SIMPLIFIED
// ============================================

async function loadPublicAnnouncements() {
    console.log("Loading public announcements");
    const container = document.getElementById('publicAnnouncements');
    if (!container) return;
    
    try {
        container.innerHTML = '<div class="loading-announcements"><i class="fas fa-spinner fa-spin"></i><p>Loading announcements...</p></div>';
        
        // Fetch a bounded set of the most recent announcements, then filter for public ones
        const snapshot = await db.collection("announcements")
            .orderBy("createdAt", "desc")
            .limit(50)
            .get();
        console.log("Found announcements:", snapshot.size);
        
        if (snapshot.empty) {
            container.innerHTML = '<div class="no-announcements"><i class="fas fa-bell-slash"></i><p>No announcements yet</p></div>';
            return;
        }
        
        // Filter for public announcements
        const publicAnnouncements = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.audience === 'public') {
                publicAnnouncements.push({ id: doc.id, ...data });
            }
        });
        
        console.log("Public announcements:", publicAnnouncements.length);
        
        if (publicAnnouncements.length === 0) {
            container.innerHTML = '<div class="no-announcements"><i class="fas fa-bell-slash"></i><p>No public announcements</p></div>';
            return;
        }
        
        // Sort by date (newest first)
        publicAnnouncements.sort((a, b) => {
            return b.createdAt?.toDate() - a.createdAt?.toDate();
        });
        
        // Display announcements
        container.innerHTML = '';
        publicAnnouncements.forEach(ann => {
            const date = ann.createdAt?.toDate() ? 
                ann.createdAt.toDate().toLocaleDateString('en-GB') : 'Recent';
            
            const card = document.createElement('div');
            card.className = 'announcement-card';
            card.innerHTML = `
                <div class="announcement-header">
                    <h4>${AppUtils.sanitizeInput(ann.title)}</h4>
                    <span class="announcement-category">${AppUtils.sanitizeInput(ann.category)}</span>
                </div>
                <div class="announcement-body">
                    <p>${AppUtils.sanitizeInput(ann.message)}</p>
                </div>
                <div class="announcement-footer">
                    <span><i class="fas fa-user"></i> ${AppUtils.sanitizeInput(ann.author)}</span>
                    <span><i class="fas fa-calendar"></i> ${date}</span>
                </div>
            `;
            container.appendChild(card);
        });
        
    } catch (error) {
        console.error("Error loading public announcements:", error);
        container.innerHTML = `
            <div class="announcement-error">
                <i class="fas fa-exclamation-circle"></i>
                <p>Error: ${error.message}</p>
            </div>
        `;
    }
}

async function loadStudentAnnouncements() {
    console.log("Loading student announcements");
    const container = document.getElementById('studentAnnouncements');
    if (!container) return;
    
    try {
        container.innerHTML = '<div class="loading-announcements"><i class="fas fa-spinner fa-spin"></i><p>Loading...</p></div>';
        
        // Get ALL announcements
        const snapshot = await db.collection("announcements").get();
        console.log("Total announcements found:", snapshot.size);
        
        if (snapshot.empty) {
            container.innerHTML = '<div class="no-announcements"><i class="fas fa-bell-slash"></i><p>No announcements</p></div>';
            return;
        }
        
        // Filter for students (student or public)
        const studentAnnouncements = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.audience === 'student' || data.audience === 'public') {
                studentAnnouncements.push({ id: doc.id, ...data });
            }
        });
        
        console.log("Student announcements:", studentAnnouncements.length);
        
        if (studentAnnouncements.length === 0) {
            container.innerHTML = '<div class="no-announcements"><i class="fas fa-bell-slash"></i><p>No announcements for students</p></div>';
            return;
        }
        
        // Sort by date
        studentAnnouncements.sort((a, b) => {
            return b.createdAt?.toDate() - a.createdAt?.toDate();
        });
        
        // Display
        container.innerHTML = '';
        studentAnnouncements.forEach(ann => {
            const date = ann.createdAt?.toDate() ? 
                ann.createdAt.toDate().toLocaleDateString('en-GB') : 'Recent';
            
            const audienceBadge = ann.audience === 'student' ? 
                '<span class="student-badge">FOR STUDENTS</span>' : '';
            
            const card = document.createElement('div');
            card.className = 'announcement-card';
            card.innerHTML = `
                <div class="announcement-header">
                    <h4>${AppUtils.sanitizeInput(ann.title)} ${audienceBadge}</h4>
                    <span class="announcement-category">${AppUtils.sanitizeInput(ann.category)}</span>
                </div>
                <div class="announcement-body">
                    <p>${AppUtils.sanitizeInput(ann.message)}</p>
                </div>
                <div class="announcement-footer">
                    <span><i class="fas fa-user"></i> ${AppUtils.sanitizeInput(ann.author)}</span>
                    <span><i class="fas fa-calendar"></i> ${date}</span>
                </div>
            `;
            container.appendChild(card);
        });
        
        // NEW: Update student announcement count in sidebar
        if (typeof countStudentAnnouncements === 'function') {
            countStudentAnnouncements();
        }
        
    } catch (error) {
        console.error("Error loading student announcements:", error);
        container.innerHTML = `
            <div class="announcement-error">
                <i class="fas fa-exclamation-circle"></i>
                <p>Error loading announcements</p>
            </div>
        `;
    }
}

async function loadTeacherAnnouncements() {
    console.log("Loading teacher announcements");
    const container = document.getElementById('teacherAnnouncements');
    if (!container) return;
    
    try {
        container.innerHTML = '<div class="loading-announcements"><i class="fas fa-spinner fa-spin"></i><p>Loading...</p></div>';
        
        // Get ALL announcements
        const snapshot = await db.collection("announcements").get();
        console.log("Total announcements found:", snapshot.size);
        
        if (snapshot.empty) {
            container.innerHTML = '<div class="no-announcements"><i class="fas fa-bell-slash"></i><p>No announcements</p></div>';
            return;
        }
        
        // Filter for teachers (teacher or public)
        const teacherAnnouncements = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.audience === 'teacher' || data.audience === 'public') {
                teacherAnnouncements.push({ id: doc.id, ...data });
            }
        });
        
        console.log("Teacher announcements:", teacherAnnouncements.length);
        
        if (teacherAnnouncements.length === 0) {
            container.innerHTML = '<div class="no-announcements"><i class="fas fa-bell-slash"></i><p>No announcements for teachers</p></div>';
            return;
        }
        
        // Sort by date
        teacherAnnouncements.sort((a, b) => {
            return b.createdAt?.toDate() - a.createdAt?.toDate();
        });
        
        // Display
        container.innerHTML = '';
        teacherAnnouncements.forEach(ann => {
            const date = ann.createdAt?.toDate() ? 
                ann.createdAt.toDate().toLocaleDateString('en-GB') : 'Recent';
            
            const audienceBadge = ann.audience === 'teacher' ? 
                '<span class="teacher-badge">FOR TEACHERS</span>' : '';
            
            const card = document.createElement('div');
            card.className = 'announcement-card';
            card.innerHTML = `
                <div class="announcement-header">
                    <h4>${AppUtils.sanitizeInput(ann.title)} ${audienceBadge}</h4>
                    <span class="announcement-category">${AppUtils.sanitizeInput(ann.category)}</span>
                </div>
                <div class="announcement-body">
                    <p>${AppUtils.sanitizeInput(ann.message)}</p>
                </div>
                <div class="announcement-footer">
                    <span><i class="fas fa-user"></i> ${AppUtils.sanitizeInput(ann.author)}</span>
                    <span><i class="fas fa-calendar"></i> ${date}</span>
                </div>
            `;
            container.appendChild(card);
        });
        
        // NEW: Update teacher announcement count in sidebar
        if (typeof countTeacherAnnouncements === 'function') {
            countTeacherAnnouncements();
        }
        
    } catch (error) {
        console.error("Error loading teacher announcements:", error);
        container.innerHTML = `
            <div class="announcement-error">
                <i class="fas fa-exclamation-circle"></i>
                <p>Error loading announcements</p>
            </div>
        `;
    }
}

async function loadAdminAnnouncements() {
    console.log("Loading admin announcements");
    const container = document.getElementById('announcementsList');
    if (!container) return;
    
    try {
        container.innerHTML = '<tr><td colspan="7" class="text-center"><i class="fas fa-spinner fa-spin"></i> Loading...</td></tr>';
        
        const snapshot = await db.collection("announcements")
            .orderBy("createdAt", "desc")
            .limit(50)
            .get();
        
        console.log("Admin found announcements:", snapshot.size);
        
        if (snapshot.empty) {
            container.innerHTML = '<tr><td colspan="7" class="text-center"><i class="fas fa-bell-slash"></i> No announcements yet</td></tr>';
            return;
        }
        
        container.innerHTML = '';
        let counter = 1;
        snapshot.forEach(doc => {
            const data = doc.data();
            const id = doc.id;
            
            const date = data.createdAt?.toDate() ? 
                data.createdAt.toDate().toLocaleDateString('en-GB') : 'Recent';
            
            // Audience color
            let audienceColor = 'secondary';
            if (data.audience === 'student') audienceColor = 'primary';
            if (data.audience === 'teacher') audienceColor = 'warning';
            if (data.audience === 'public') audienceColor = 'success';
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${counter}</td>
                <td>
                    <strong>${AppUtils.sanitizeInput(data.title)}</strong>
                    <div class="text-small">${AppUtils.sanitizeInput(data.message.substring(0, 50))}${data.message.length > 50 ? '...' : ''}</div>
                </td>
                <td>
                    <span class="badge badge-${audienceColor}">${AppUtils.sanitizeInput(data.audience.toUpperCase())}</span>
                </td>
                <td>
                    <span class="badge badge-light">${AppUtils.sanitizeInput(data.category)}</span>
                </td>
                <td>${date}</td>
                <td>${AppUtils.sanitizeInput(data.author)}</td>
                <td>
                    <button class="btn-action btn-danger" onclick="deleteAnnouncement('${id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            container.appendChild(row);
            counter++;
        });
        
        // NEW: Update admin announcement count in sidebar and statistics
        if (typeof countAdminAnnouncements === 'function') {
            countAdminAnnouncements();
        }
        
    } catch (error) {
        console.error("Error loading admin announcements:", error);
        container.innerHTML = '<tr><td colspan="7" class="text-center text-danger"><i class="fas fa-exclamation-circle"></i> Error loading announcements</td></tr>';
    }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Auto-load announcements when page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log("DOM loaded, checking for announcement containers");
    
    // Wait a bit then check what page we're on
    setTimeout(() => {
        // Check console for debugging
        console.log("Checking which page we're on...");
        
        // Check for public announcements (homepage)
        if (document.getElementById('publicAnnouncements')) {
            console.log("Homepage detected, loading public announcements");
            loadPublicAnnouncements();
        }
        
        // Check for student announcements
        if (document.getElementById('studentAnnouncements')) {
            console.log("Student dashboard detected, loading student announcements");
            loadStudentAnnouncements();
        }
        
        // Check for teacher announcements
        if (document.getElementById('teacherAnnouncements')) {
            console.log("Teacher dashboard detected, loading teacher announcements");
            loadTeacherAnnouncements();
        }
        
        // Check for admin announcements
        if (document.getElementById('announcementsList')) {
            console.log("Admin dashboard detected, loading admin announcements");
            loadAdminAnnouncements();
        }
    }, 1000); // Wait 1 second for page to fully load
});