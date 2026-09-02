// ============================================
// UTILITY FUNCTIONS FOR ERROR HANDLING & PERFORMANCE
// ============================================

const AppUtils = {
    // Debounce function for performance
    debounce: function(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    // Format date nicely
    formatDate: function(timestamp) {
        if (!timestamp) return 'N/A';
        
        let date;
        try {
            if (timestamp.seconds) {
                date = new Date(timestamp.seconds * 1000);
            } else if (timestamp instanceof Date) {
                date = timestamp;
            } else {
                date = new Date(timestamp);
            }
        } catch (error) {
            console.error('Error formatting date:', error);
            return 'Invalid Date';
        }
        
        return date.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },
    
    // Format file size
    formatFileSize: function(bytes) {
        if (bytes === 0 || bytes === undefined || bytes === null) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },
    
    // Validate email
    validateEmail: function(email) {
        if (!email || typeof email !== 'string') return false;
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },
    
    // Validate phone number (Ghana format)
    validatePhone: function(phone) {
        if (!phone || typeof phone !== 'string') return false;
        const re = /^(\+233|0)[0-9]{9}$/;
        return re.test(phone.replace(/\s/g, ''));
    },
    
    // Generate random ID
    generateId: function(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    },
    
    // Safe parse JSON
    safeParse: function(jsonString, defaultValue = {}) {
        if (!jsonString || typeof jsonString !== 'string') return defaultValue;
        
        try {
            return JSON.parse(jsonString);
        } catch (error) {
            console.error('Error parsing JSON:', error);
            return defaultValue;
        }
    },
    
    // Check if user is online
    isOnline: function() {
        return navigator.onLine;
    },
    
    // Cache data with expiry
    setCache: function(key, data, expiryMinutes = 60) {
        if (!key || typeof key !== 'string') return;
        
        const item = {
            data: data,
            expiry: new Date().getTime() + (expiryMinutes * 60 * 1000)
        };
        
        try {
            localStorage.setItem(key, JSON.stringify(item));
        } catch (error) {
            console.error('Error setting cache:', error);
        }
    },
    
    // Get cached data
    getCache: function(key) {
        if (!key || typeof key !== 'string') return null;
        
        try {
            const itemStr = localStorage.getItem(key);
            if (!itemStr) return null;
            
            const item = JSON.parse(itemStr);
            const now = new Date().getTime();
            
            if (now > item.expiry) {
                localStorage.removeItem(key);
                return null;
            }
            
            return item.data;
        } catch (error) {
            console.error('Error getting cache:', error);
            return null;
        }
    },
    
    // Clear cache
    clearCache: function(key) {
        if (!key || typeof key !== 'string') return;
        
        try {
            localStorage.removeItem(key);
        } catch (error) {
            console.error('Error clearing cache:', error);
        }
    },
    
    // Show loading overlay
    showLoading: function(message = 'Loading...') {
        // Check if document is available (for SSR)
        if (typeof document === 'undefined') return;
        
        let overlay = document.getElementById('globalLoadingOverlay');
        
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'globalLoadingOverlay';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(0,0,0,0.7);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 9999;
                color: white;
                font-size: 1.2rem;
                flex-direction: column;
            `;
            document.body.appendChild(overlay);
        }
        
        overlay.innerHTML = `
            <i class="fas fa-spinner fa-spin" style="font-size: 3rem; margin-bottom: 20px;"></i>
            <p>${message}</p>
        `;
        overlay.style.display = 'flex';
    },
    
    // Hide loading overlay
    hideLoading: function() {
        // Check if document is available
        if (typeof document === 'undefined') return;
        
        const overlay = document.getElementById('globalLoadingOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    },
    
    // Copy to clipboard
    copyToClipboard: function(text) {
        return new Promise((resolve, reject) => {
            if (!text || typeof text !== 'string') {
                reject(new Error('Invalid text to copy'));
                return;
            }
            
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(resolve).catch(reject);
            } else {
                // Fallback for older browsers or insecure contexts
                const textarea = document.createElement('textarea');
                textarea.value = text;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                
                try {
                    const successful = document.execCommand('copy');
                    document.body.removeChild(textarea);
                    successful ? resolve() : reject(new Error('Copy failed'));
                } catch (error) {
                    document.body.removeChild(textarea);
                    reject(error);
                }
            }
        });
    },
    
    // Download file
    downloadFile: function(data, filename, type = 'text/plain') {
        // Check if document is available
        if (typeof document === 'undefined') return;
        
        if (!data || !filename) {
            console.error('Data and filename are required for download');
            return;
        }
        
        try {
            const blob = new Blob([data], { type: type });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            
            // Cleanup
            setTimeout(() => {
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            }, 100);
        } catch (error) {
            console.error('Error downloading file:', error);
        }
    },
    
    // Get current academic year
    getAcademicYear: function() {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth(); // 0 = January
        
        // If month is August or later, academic year is currentYear-nextYear
        // Otherwise, it's previousYear-currentYear
        if (month >= 7) { // August = 7
            return `${year}-${year + 1}`;
        } else {
            return `${year - 1}-${year}`;
        }
    },
    
    // Calculate age from date of birth
    calculateAge: function(dateOfBirth) {
        if (!dateOfBirth) return null;
        
        try {
            const birthDate = new Date(dateOfBirth);
            const today = new Date();
            let age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
            }
            
            return age;
        } catch (error) {
            console.error('Error calculating age:', error);
            return null;
        }
    },
    
    // Sanitize input (basic XSS protection)
    sanitizeInput: function(input) {
        if (typeof input !== 'string') return input;
        
        return input
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;')
            .replace(/\//g, '&#x2F;');
    },
    
    // Truncate text with ellipsis
    truncateText: function(text, maxLength = 100) {
        if (!text || typeof text !== 'string') return '';
        if (text.length <= maxLength) return text;
        
        return text.substring(0, maxLength) + '...';
    },
    
    // Format currency (Ghana Cedis)
    formatCurrency: function(amount) {
        if (isNaN(amount)) return 'GH¢ 0.00';
        return 'GH¢ ' + parseFloat(amount).toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    },
    
    // Sidebar toggle utility function
    toggleSidebar: function() {
        const sidebar = document.getElementById('dashboardSidebar');
        const toggleBtn = document.getElementById('sidebarToggle');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (!sidebar || !toggleBtn) return;
        
        const isMobile = window.innerWidth <= 768;
        const isTablet = window.innerWidth <= 1024 && window.innerWidth > 768;
        
        if (isMobile) {
            // Mobile behavior
            const isOpen = sidebar.classList.contains('mobile-open');
            if (isOpen) {
                sidebar.classList.remove('mobile-open');
                if (overlay) overlay.classList.remove('active');
            } else {
                sidebar.classList.add('mobile-open');
                if (overlay) overlay.classList.add('active');
            }
        } else if (isTablet) {
            // Tablet behavior
            const isExpanded = sidebar.classList.contains('expanded');
            if (isExpanded) {
                sidebar.classList.remove('expanded');
            } else {
                sidebar.classList.add('expanded');
            }
        }
    },
    
    // Close sidebar utility function
    closeSidebar: function() {
        const sidebar = document.getElementById('dashboardSidebar');
        const overlay = document.getElementById('sidebarOverlay');
        const toggleBtn = document.getElementById('sidebarToggle');
        const toggleIcon = document.getElementById('sidebarIcon');
        
        if (sidebar) {
            sidebar.classList.remove('mobile-open');
            sidebar.classList.remove('expanded');
        }
        
        if (overlay) {
            overlay.classList.remove('active');
        }
        
        if (toggleIcon) {
            toggleIcon.classList.remove('fa-times');
            toggleIcon.classList.add('fa-bars');
        }
    },
    
    // Initialize sidebar functionality
    initSidebar: function() {
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebarIcon = document.getElementById('sidebarIcon');
        const dashboardSidebar = document.getElementById('dashboardSidebar');
        const sidebarOverlay = document.getElementById('sidebarOverlay');
        
        if (!sidebarToggle || !dashboardSidebar) return;
        
        // Check screen width
        const isMobile = window.innerWidth <= 768;
        const isTablet = window.innerWidth <= 1024 && window.innerWidth > 768;
        
        // Toggle sidebar on button click
        sidebarToggle.addEventListener('click', function() {
            if (isMobile) {
                // Mobile: toggle sidebar with overlay
                dashboardSidebar.classList.toggle('mobile-open');
                if (sidebarOverlay) sidebarOverlay.classList.toggle('active');
                sidebarIcon.classList.toggle('fa-bars');
                sidebarIcon.classList.toggle('fa-times');
            } else if (isTablet) {
                // Tablet: toggle expanded state
                dashboardSidebar.classList.toggle('expanded');
                sidebarIcon.classList.toggle('fa-bars');
                sidebarIcon.classList.toggle('fa-times');
            }
        });
        
        // Close sidebar when clicking overlay (mobile only)
        if (sidebarOverlay && isMobile) {
            sidebarOverlay.addEventListener('click', function() {
                dashboardSidebar.classList.remove('mobile-open');
                sidebarOverlay.classList.remove('active');
                sidebarIcon.classList.remove('fa-times');
                sidebarIcon.classList.add('fa-bars');
            });
        }
        
        // Close sidebar when clicking outside on tablet
        if (isTablet) {
            document.addEventListener('click', function(event) {
                const isClickInsideSidebar = dashboardSidebar.contains(event.target);
                const isClickOnToggle = sidebarToggle.contains(event.target);
                
                if (!isClickInsideSidebar && !isClickOnToggle && dashboardSidebar.classList.contains('expanded')) {
                    dashboardSidebar.classList.remove('expanded');
                    sidebarIcon.classList.remove('fa-times');
                    sidebarIcon.classList.add('fa-bars');
                }
            });
        }
        
        // Close sidebar when clicking a link (mobile only)
        if (isMobile) {
            const sidebarLinks = dashboardSidebar.querySelectorAll('a');
            sidebarLinks.forEach(link => {
                link.addEventListener('click', function() {
                    dashboardSidebar.classList.remove('mobile-open');
                    if (sidebarOverlay) sidebarOverlay.classList.remove('active');
                    sidebarIcon.classList.remove('fa-times');
                    sidebarIcon.classList.add('fa-bars');
                });
            });
        }
        
        // Handle window resize
        window.addEventListener('resize', AppUtils.debounce(function() {
            const newIsMobile = window.innerWidth <= 768;
            const newIsTablet = window.innerWidth <= 1024 && window.innerWidth > 768;
            
            // Reset sidebar state when switching between mobile and desktop
            if ((isMobile && !newIsMobile) || (isTablet && !newIsTablet)) {
                dashboardSidebar.classList.remove('mobile-open');
                dashboardSidebar.classList.remove('expanded');
                if (sidebarOverlay) sidebarOverlay.classList.remove('active');
                sidebarIcon.classList.remove('fa-times');
                sidebarIcon.classList.add('fa-bars');
            }
        }, 250));
        
        // Tablet: expand sidebar on hover
        if (isTablet) {
            dashboardSidebar.addEventListener('mouseenter', function() {
                if (!dashboardSidebar.classList.contains('expanded')) {
                    dashboardSidebar.classList.add('expanded');
                }
            });
            
            dashboardSidebar.addEventListener('mouseleave', function() {
                if (dashboardSidebar.classList.contains('expanded')) {
                    // Only collapse if not toggled open
                    if (!sidebarIcon.classList.contains('fa-times')) {
                        dashboardSidebar.classList.remove('expanded');
                    }
                }
            });
        }
    },
    
    // Show a confirm dialog (ARIA-accessible, promise-based). Resolves true/false.
    confirm: function(message, title = 'Please confirm', confirmLabel = 'Confirm', danger = false) {
        if (typeof document === 'undefined') return Promise.resolve(false);
        
        return new Promise(function(resolve) {
            const modal = document.createElement('div');
            modal.className = 'modal active confirm-modal';
            modal.setAttribute('role', 'alertdialog');
            modal.setAttribute('aria-modal', 'true');
            modal.setAttribute('aria-labelledby', 'confirmModalTitle');
            
            modal.innerHTML = `
                <div class="modal-content" style="max-width: 460px;">
                    <div class="modal-header">
                        <h2 id="confirmModalTitle"><i class="fas fa-question-circle"></i> ${AppUtils.sanitizeInput(title)}</h2>
                        <button class="close-modal" aria-label="Cancel">&times;</button>
                    </div>
                    <div class="modal-body">
                        <p>${AppUtils.sanitizeInput(message)}</p>
                    </div>
                    <div class="modal-footer">
                        <button class="btn-secondary confirm-cancel">Cancel</button>
                        <button class="btn-primary confirm-ok" ${danger ? 'style="background-color:#dc3545;border-color:#dc3545;"' : ''}>${AppUtils.sanitizeInput(confirmLabel)}</button>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
            
            const cleanup = function(result) {
                if (modal.parentNode) modal.parentNode.removeChild(modal);
                resolve(result);
            };
            
            modal.querySelector('.confirm-ok').addEventListener('click', function() { cleanup(true); });
            modal.querySelector('.confirm-cancel').addEventListener('click', function() { cleanup(false); });
            modal.querySelector('.close-modal').addEventListener('click', function() { cleanup(false); });
            modal.addEventListener('click', function(e) { if (e.target === modal) cleanup(false); });
            
            const onKey = function(e) {
                if (e.key === 'Escape') {
                    cleanup(false);
                    document.removeEventListener('keydown', onKey);
                }
            };
            document.addEventListener('keydown', onKey);
            
            const okBtn = modal.querySelector('.confirm-ok');
            if (okBtn) setTimeout(function() { okBtn.focus(); }, 10);
        });
    },
    
    // Show a toast notification
    showToast: function(title, message, type = 'info', options = {}) {
        if (typeof document === 'undefined') return;
        
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        
        const validTypes = ['success', 'error', 'warning', 'info'];
        if (validTypes.indexOf(type) === -1) type = 'info';
        
        const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', warning: 'fa-exclamation-triangle', info: 'fa-info-circle' };
        
        const toast = document.createElement('div');
        toast.className = 'toast ' + type;
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.innerHTML = `
            <i class="fas ${icons[type]}"></i>
            <div class="toast-content">
                <div class="toast-title">${AppUtils.sanitizeInput(title)}</div>
                <div class="toast-message">${AppUtils.sanitizeInput(message)}</div>
            </div>
            <button class="toast-close" aria-label="Dismiss notification">&times;</button>
        `;
        
        container.appendChild(toast);
        
        const dismiss = function() {
            toast.style.transition = 'opacity 0.3s ease';
            toast.style.opacity = '0';
            setTimeout(function() {
                if (toast.parentNode) toast.parentNode.removeChild(toast);
            }, 300);
        };
        
        toast.querySelector('.toast-close').addEventListener('click', dismiss);
        
        if (!options.persist) {
            setTimeout(dismiss, options.duration || 4500);
        }
        
        return toast;
    },
    
    // Map a Firestore/app error to a friendly user message
    friendlyErrorMessage: function(error) {
        if (!error) return 'Something went wrong. Please try again.';
        
        const code = error.code || '';
        switch (code) {
            case 'permission-denied':
                return 'You do not have permission to perform this action.';
            case 'unavailable':
            case 'network-error':
                return 'Network error. Please check your connection and try again.';
            case 'not-found':
                return 'The requested record could not be found.';
            case 'already-exists':
                return 'This record already exists.';
            case 'auth/invalid-login-credentials':
            case 'auth/wrong-password':
            case 'auth/user-not-found':
                return 'Invalid email or password.';
            case 'auth/too-many-requests':
                return 'Too many attempts. Please try again later.';
            case 'auth/email-already-in-use':
                return 'An account with this email already exists.';
            case 'auth/weak-password':
                return 'Password is too weak. Use at least 6 characters.';
            case 'auth/network-request-failed':
                return 'Network error. Please check your connection and try again.';
            default:
                return 'Something went wrong. Please try again.';
        }
    },
    
    // Centralized error handling
    handleError: function(error, context = '') {
        if (error) {
            console.error((context ? context + ': ' : '') + (error.message || error));
        }
        if (typeof document !== 'undefined') {
            AppUtils.showToast('Something went wrong', AppUtils.friendlyErrorMessage(error), 'error');
        }
        return AppUtils.friendlyErrorMessage(error);
    },
    
    // Detect whether the Firebase SDK failed to load from the CDN
    firebaseUnavailable: function() {
        return typeof window.firebase === 'undefined' ||
            !window.firebase.app ||
            typeof window.auth === 'undefined' ||
            typeof window.db === 'undefined';
    },
    
    // Show a persistent banner if the Firebase CDN failed to load
    initFirebaseFallback: function() {
        if (typeof document === 'undefined') return;
        if (AppUtils.firebaseUnavailable()) {
            AppUtils.showToast('Connection issue', 'The school portal could not connect to its services. Please check your connection and refresh the page.', 'warning', { persist: true });
        }
    }
};

// Make available globally
window.AppUtils = AppUtils;

// Initialize sidebar when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        AppUtils.initSidebar();
        AppUtils.initFirebaseFallback();
    });
} else {
    AppUtils.initSidebar();
    AppUtils.initFirebaseFallback();
}