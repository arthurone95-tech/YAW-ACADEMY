// ============================================
// TEACHER RESULTS MANAGEMENT FUNCTIONS - UPDATED
// ============================================
// These functions are for the enter-results.html page
// Updated with Nursery 1/2 and Kindergarten 1/2 structure
// ============================================

let currentTeacherUser = null;
let teacherAssignedClasses = [];
let classStudentsList = [];
let currentResultsData = null;
let academicYears = [];

// NEW: Class levels structure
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

// NEW: Promotion flow mapping
const promotionFlow = {
    'creche': 'nursery1',
    'nursery1': 'nursery2',
    'nursery2': 'kg1',
    'kg1': 'kg2',
    'kg2': 'basic1',
    'basic1': 'basic2',
    'basic2': 'basic3',
    'basic3': 'basic4',
    'basic4': 'basic5',
    'basic5': 'basic6',
    'basic6': 'jhs1',
    'jhs1': 'jhs2',
    'jhs2': 'jhs3',
    'jhs3': 'graduated'
};

// NEW: Get display name for class
function getClassDisplayName(classValue) {
    const classObj = classLevels.find(c => c.value === classValue);
    return classObj ? classObj.label : classValue.toUpperCase();
}

// NEW: Get next class for promotion
function getNextClass(currentClass) {
    return promotionFlow[currentClass] || null;
}

// Initialize enter results page
async function initializeEnterResultsPage() {
    console.log('Initializing enter results page...');
    
    try {
        // Show loading
        document.getElementById('loading').style.display = 'block';
        
        // Get current teacher
        currentTeacherUser = auth.currentUser;
        if (!currentTeacherUser) {
            window.location.href = 'login.html';
            return;
        }
        
        // Get teacher data
        const teacherDoc = await db.collection('teachers').doc(currentTeacherUser.uid).get();
        if (teacherDoc.exists) {
            const teacherData = teacherDoc.data();
            teacherAssignedClasses = teacherData.assignedClasses || [];
            
            // Populate assigned classes dropdown
            populateAssignedClasses();
            
            // Populate academic years
            await populateAcademicYears();
            
            // Load recent results
            await loadRecentResults();
        }
        
        // Hide loading
        document.getElementById('loading').style.display = 'none';
        
        // Setup event listeners
        setupResultsEventListeners();
        
        showMessage('Results portal ready! Select parameters to begin.', 'success');
        
    } catch (error) {
        console.error('Error initializing enter results:', error);
        showMessage('Error loading portal: ' + error.message, 'error');
        document.getElementById('loading').style.display = 'none';
    }
}

// Populate assigned classes dropdown
function populateAssignedClasses() {
    const classSelect = document.getElementById('selectedClass');
    classSelect.innerHTML = '<option value="">Select Class</option>';
    
    teacherAssignedClasses.forEach(className => {
        const option = document.createElement('option');
        option.value = className;
        option.textContent = getClassDisplayName(className); // Use display name
        classSelect.appendChild(option);
    });
    
    if (teacherAssignedClasses.length === 1) {
        classSelect.value = teacherAssignedClasses[0];
        loadStudentsForClass(teacherAssignedClasses[0]);
    }
}

// Populate academic years dropdown
async function populateAcademicYears() {
    const yearSelect = document.getElementById('academicYear');
    yearSelect.innerHTML = '<option value="">Select Academic Year</option>';
    
    // Get current year
    const currentYear = new Date().getFullYear();
    
    // Generate current and next academic year
    const currentAcademicYear = `${currentYear}-${currentYear + 1}`;
    const nextAcademicYear = `${currentYear + 1}-${currentYear + 2}`;
    
    academicYears = [currentAcademicYear, nextAcademicYear];
    
    academicYears.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearSelect.appendChild(option);
    });
    
    // Set default to current academic year
    yearSelect.value = currentAcademicYear;
}

// Load students for selected class
async function loadStudentsForClass(className) {
    try {
        const studentSelect = document.getElementById('selectedStudent');
        studentSelect.innerHTML = '<option value="">Select Student</option>';
        
        // Display class level with proper name
        document.getElementById('classLevelDisplay').value = getClassDisplayName(className);
        
        // Query students in this class
        const snapshot = await db.collection('students')
            .where('class', '==', className)
            .orderBy('firstName')
            .get();
        
        classStudentsList = [];
        snapshot.forEach(doc => {
            const student = {
                id: doc.id,
                ...doc.data()
            };
            
            classStudentsList.push(student);
            
            const option = document.createElement('option');
            option.value = doc.id;
            option.textContent = `${student.firstName} ${student.lastName}`;
            studentSelect.appendChild(option);
        });
        
        if (classStudentsList.length === 0) {
            showMessage(`No students found in ${getClassDisplayName(className)} class.`, 'info');
        } else {
            showMessage(`Loaded ${classStudentsList.length} students for ${getClassDisplayName(className)}`, 'success');
        }
        
    } catch (error) {
        console.error('Error loading students:', error);
        showMessage('Error loading students: ' + error.message, 'error');
    }
}

// Load student for results entry
async function loadStudentForResults() {
    try {
        // Get selected values
        const academicYear = document.getElementById('academicYear').value;
        const term = document.getElementById('term').value;
        const className = document.getElementById('selectedClass').value;
        const studentId = document.getElementById('selectedStudent').value;
        
        // Validate selections
        if (!academicYear || !term || !className || !studentId) {
            showMessage('Please select all required fields (Academic Year, Term, Class, and Student).', 'error');
            return;
        }
        
        // Find selected student
        const selectedStudent = classStudentsList.find(s => s.id === studentId);
        if (!selectedStudent) {
            showMessage('Student not found. Please select again.', 'error');
            return;
        }
        
        // Check if results already exist for this term
        const existingResults = await checkExistingResults(studentId, academicYear, term);
        
        // Initialize results data
        currentResultsData = {
            studentId: studentId,
            studentName: `${selectedStudent.firstName} ${selectedStudent.lastName}`,
            studentClass: className,
            academicYear: academicYear,
            term: term,
            subjects: [],
            attendance: '',
            totalDays: '',
            conduct: '',
            attitude: '',
            interest: '',
            teacherRemarks: '',
            headTeacherRemarks: '',
            promotedTo: '',
            nextTermBegins: '',
            bills: {
                schoolFees: 0,
                arrears: 0,
                motivationalFees: 0,
                maintenanceFees: 0,
                firstAid: 0,
                total: 0
            },
            existingResultId: existingResults ? existingResults.id : null
        };
        
        // Update UI with proper class name
        document.getElementById('currentStudentName').textContent = currentResultsData.studentName;
        document.getElementById('currentStudentClass').textContent = getClassDisplayName(className);
        document.getElementById('currentAcademicYear').textContent = academicYear;
        document.getElementById('currentTerm').textContent = term;
        
        // Generate subjects form based on class level
        generateSubjectsForm(className, existingResults);
        
        // Setup validation listeners
        setupValidationListeners();
        
        // NEW: Populate promotion dropdown with valid options
        populatePromotionDropdown(className);
        
        // Pre-fill existing data if available
        if (existingResults) {
            prefillExistingResults(existingResults);
            showMessage(`Editing existing results for ${term} ${academicYear}.`, 'info');
        } else {
            showMessage(`Ready to enter new results for ${selectedStudent.firstName}.`, 'success');
        }
        
        // Show results entry section
        document.getElementById('resultsEntrySection').style.display = 'block';
        document.getElementById('resultsEntrySection').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        console.error('Error loading student:', error);
        showMessage('Error loading student: ' + error.message, 'error');
    }
}

// NEW: Populate promotion dropdown with valid options
function populatePromotionDropdown(currentClass) {
    const promotionSelect = document.getElementById('promotedTo');
    
    // Get the next class according to promotion flow
    const nextClass = getNextClass(currentClass);
    
    // Reset dropdown
    promotionSelect.innerHTML = '<option value="">Same Class (Repeat)</option>';
    
    // Add valid promotion options
    if (nextClass) {
        const nextClassDisplay = getClassDisplayName(nextClass);
        promotionSelect.innerHTML += `<option value="${nextClass}">${nextClassDisplay}</option>`;
    }
    
    // Add graduated option for JHS 3
    if (currentClass === 'jhs3') {
        promotionSelect.innerHTML += `<option value="graduated">Graduated</option>`;
    }
    
    // Set default to repeat/same class
    promotionSelect.value = '';
}

// Check for existing results
async function checkExistingResults(studentId, academicYear, term) {
    try {
        const query = await db.collection('results')
            .where('studentId', '==', studentId)
            .where('academicYear', '==', academicYear)
            .where('term', '==', term)
            .limit(1)
            .get();
        
        if (!query.empty) {
            const doc = query.docs[0];
            return {
                id: doc.id,
                ...doc.data()
            };
        }
        return null;
    } catch (error) {
        console.error('Error checking existing results:', error);
        return null;
    }
}

// Generate subjects form based on class level
function generateSubjectsForm(className, existingResults = null) {
    const container = document.getElementById('subjectsContainer');
    
    // Get subjects for this class level
    const subjects = getSubjectsForClass(className);
    
    // Determine if it's Creche (uses VG/G/NH) or other classes (uses scores)
    const isCreche = className === 'creche';
    const isEarlyYears = ['nursery1', 'nursery2', 'kg1', 'kg2'].includes(className);
    
    let subjectsHTML = '';
    
    if (isCreche) {
        // Creche: VG/G/NH selection with headings
        let selectableIndex = 0; // Separate index for selectable items only
        
        subjects.forEach((subject, index) => {
            if (isHeading(subject)) {
                // This is a heading - display as heading row
                subjectsHTML += `
                    <div class="subject-row creche-subject heading-row">
                        <div class="subject-name">
                            <label style="font-weight: bold; font-size: 16px; color: #000;">${subject}</label>
                        </div>
                        <div class="subject-grades">
                            <!-- No input controls for headings -->
                        </div>
                    </div>
                `;
            } else {
                // This is a regular assessment item
                const existingSubject = existingResults?.subjects?.find(s => s.name === subject);
                const selectedVG = existingSubject?.grade === 'VG' ? 'checked' : '';
                const selectedG = existingSubject?.grade === 'G' ? 'checked' : '';
                const selectedNH = existingSubject?.grade === 'NH' ? 'checked' : '';
                
                subjectsHTML += `
                    <div class="subject-row creche-subject">
                        <div class="subject-name">
                            <label>${subject}</label>
                        </div>
                        <div class="subject-grades">
                            <label class="grade-option">
                                <input type="radio" name="subject_${selectableIndex}" value="VG" ${selectedVG}>
                                <span>VG</span>
                            </label>
                            <label class="grade-option">
                                <input type="radio" name="subject_${selectableIndex}" value="G" ${selectedG}>
                                <span>G</span>
                            </label>
                            <label class="grade-option">
                                <input type="radio" name="subject_${selectableIndex}" value="NH" ${selectedNH}>
                                <span>NH</span>
                            </label>
                        </div>
                    </div>
                `;
                selectableIndex++;
            }
        });
    } else if (isEarlyYears) {
        // Nursery 1, Nursery 2, KG 1, KG 2: Use simplified scoring (VG/G/NH)
        subjectsHTML = `
            <div class="subject-header-row early-years-header">
                <div class="subject-name-col">LEARNING AREAS</div>
                <div class="subject-grade-col">VERY GOOD (VG)</div>
                <div class="subject-grade-col">GOOD (G)</div>
                <div class="subject-grade-col">NEEDS HELP (NH)</div>
            </div>
        `;
        
        subjects.forEach((subject, index) => {
            const existingSubject = existingResults?.subjects?.find(s => s.name === subject);
            const selectedVG = existingSubject?.grade === 'VG' ? 'checked' : '';
            const selectedG = existingSubject?.grade === 'G' ? 'checked' : '';
            const selectedNH = existingSubject?.grade === 'NH' ? 'checked' : '';
            
            subjectsHTML += `
                <div class="subject-row early-years-row">
                    <div class="subject-name-col">
                        <label>${subject}</label>
                    </div>
                    <div class="subject-grade-col">
                        <label class="grade-option">
                            <input type="radio" name="subject_${index}" value="VG" ${selectedVG}>
                            <span>VG</span>
                        </label>
                    </div>
                    <div class="subject-grade-col">
                        <label class="grade-option">
                            <input type="radio" name="subject_${index}" value="G" ${selectedG}>
                            <span>G</span>
                        </label>
                    </div>
                    <div class="subject-grade-col">
                        <label class="grade-option">
                            <input type="radio" name="subject_${index}" value="NH" ${selectedNH}>
                            <span>NH</span>
                        </label>
                    </div>
                </div>
            `;
        });
    } else {
        // Other classes (Basic 1+): Class Score + Exam Score
        subjectsHTML = `
            <div class="subject-header-row">
                <div class="subject-name-col">SUBJECTS</div>
                <div class="subject-score-col">CLASS SCORE (50%)</div>
                <div class="subject-score-col">EXAM SCORE (50%)</div>
                <div class="subject-total-col">TOTAL (100%)</div>
                <div class="subject-remarks-col">REMARKS</div>
            </div>
        `;
        
        subjects.forEach((subject, index) => {
            const existingSubject = existingResults?.subjects?.find(s => s.name === subject);
            const classScore = existingSubject?.classScore || '';
            const examScore = existingSubject?.examScore || '';
            const totalScore = existingSubject?.totalScore || '';
            const remarks = existingSubject?.remarks || '';
            
            subjectsHTML += `
                <div class="subject-row">
                    <div class="subject-name-col">
                        <label>${subject}</label>
                    </div>
                    <div class="subject-score-col">
                        <input type="number" 
                               class="class-score" 
                               data-index="${index}"
                               min="0" 
                               max="50" 
                               step="0.5"
                               value="${classScore}"
                               placeholder="0-50"
                               oninput="validateScore(this, ${index}, 'class')"
                               onblur="enforceMaxScore(this, 50)">
                        <div class="score-error" id="class-error-${index}" style="display: none; color: red; font-size: 12px;"></div>
                    </div>
                    <div class="subject-score-col">
                        <input type="number" 
                               class="exam-score" 
                               data-index="${index}"
                               min="0" 
                               max="50" 
                               step="0.5"
                               value="${examScore}"
                               placeholder="0-50"
                               oninput="validateScore(this, ${index}, 'exam')"
                               onblur="enforceMaxScore(this, 50)">
                        <div class="score-error" id="exam-error-${index}" style="display: none; color: red; font-size: 12px;"></div>
                    </div>
                    <div class="subject-total-col">
                        <input type="number" 
                               class="total-score" 
                               data-index="${index}"
                               readonly
                               value="${totalScore}"
                               placeholder="Auto">
                    </div>
                    <div class="subject-remarks-col">
                        <input type="text" 
                               class="subject-remarks" 
                               data-index="${index}"
                               value="${remarks}"
                               placeholder="Remarks"
                               readonly>
                    </div>
                </div>
            `;
        });
    }
    
    container.innerHTML = subjectsHTML;
}

// Get subjects for class level
function getSubjectsForClass(className) {
    // Define subjects for each class level
    const subjectsByClass = {
        'creche': [
            'LANGUAGE DEVELOPMENT',
            'Listening',
            'Speaking',
            'Reading',
            'PHYSICAL DEVELOPMENT',
            'Gross Motor',
            'Fine Motor',
            'COGNITIVE DEVELOPMENT',
            'Numbers',
            'Shapes',
            'SOCIAL-EMOTIONAL DEVELOPMENT',
            'Self-Help',
            'Interaction'
        ],
        'nursery1': [
            'Language Arts',
            'Numeracy',
            'Creative Arts',
            'Physical Development',
            'Environmental Studies',
            'Social Skills',
            'Music & Movement'
        ],
        'nursery2': [
            'Language Arts',
            'Numeracy',
            'Creative Arts',
            'Physical Development',
            'Environmental Studies',
            'Social Skills',
            'Music & Movement'
        ],
        'kg1': [
            'English Language',
            'Mathematics',
            'Science',
            'Creative Arts',
            'Our World Our People',
            'Physical Education',
            'Ghanaian Language'
        ],
        'kg2': [
            'English Language',
            'Mathematics',
            'Science',
            'Creative Arts',
            'Our World Our People',
            'Physical Education',
            'Ghanaian Language',
            'Religious & Moral Education'
        ],
        'basic1': [
            'English Language',
            'Mathematics',
            'Science',
            'Social Studies',
            'Ghanaian Language',
            'Religious & Moral Education',
            'Creative Arts',
            'Physical Education'
        ],
        'basic2': [
            'English Language',
            'Mathematics',
            'Science',
            'Social Studies',
            'Ghanaian Language',
            'Religious & Moral Education',
            'Creative Arts',
            'Physical Education'
        ],
        'basic3': [
            'English Language',
            'Mathematics',
            'Science',
            'Social Studies',
            'Ghanaian Language',
            'Religious & Moral Education',
            'Creative Arts',
            'Physical Education'
        ],
        'basic4': [
            'English Language',
            'Mathematics',
            'Science',
            'Social Studies',
            'Ghanaian Language',
            'Religious & Moral Education',
            'Creative Arts',
            'Physical Education',
            'French'
        ],
        'basic5': [
            'English Language',
            'Mathematics',
            'Science',
            'Social Studies',
            'Ghanaian Language',
            'Religious & Moral Education',
            'Creative Arts',
            'Physical Education',
            'French',
            'ICT'
        ],
        'basic6': [
            'English Language',
            'Mathematics',
            'Science',
            'Social Studies',
            'Ghanaian Language',
            'Religious & Moral Education',
            'Creative Arts',
            'Physical Education',
            'French',
            'ICT'
        ],
        'jhs1': [
            'English Language',
            'Mathematics',
            'Integrated Science',
            'Social Studies',
            'Ghanaian Language',
            'Religious & Moral Education',
            'ICT',
            'Career Technology',
            'French',
            'Creative Arts'
        ],
        'jhs2': [
            'English Language',
            'Mathematics',
            'Integrated Science',
            'Social Studies',
            'Ghanaian Language',
            'Religious & Moral Education',
            'ICT',
            'Career Technology',
            'French',
            'Creative Arts'
        ],
        'jhs3': [
            'English Language',
            'Mathematics',
            'Integrated Science',
            'Social Studies',
            'Ghanaian Language',
            'Religious & Moral Education',
            'ICT',
            'Career Technology',
            'French',
            'Creative Arts'
        ]
    };
    
    return subjectsByClass[className] || ['General Subjects'];
}

// Check if a subject string is a heading (all caps)
function isHeading(subject) {
    return subject === subject.toUpperCase();
}

// Convert display name to database name
function displayNameToDbName(displayName) {
    // Convert display name to lowercase and remove spaces
    return displayName.toLowerCase().replace(/\s+/g, '');
}

// Pre-fill existing results
function prefillExistingResults(existingResults) {
    // Fill form fields
    if (existingResults.attendance) document.getElementById('attendanceDays').value = existingResults.attendance;
    if (existingResults.totalDays) document.getElementById('totalDays').value = existingResults.totalDays;
    if (existingResults.conduct) document.getElementById('conduct').value = existingResults.conduct;
    if (existingResults.attitude) document.getElementById('attitude').value = existingResults.attitude;
    if (existingResults.interest) document.getElementById('interest').value = existingResults.interest;
    if (existingResults.teacherRemarks) document.getElementById('teacherRemarks').value = existingResults.teacherRemarks;
    if (existingResults.headTeacherRemarks) document.getElementById('headTeacherRemarks').value = existingResults.headTeacherRemarks;
    
    // Fill promotion data
    if (existingResults.promotedTo) {
        document.getElementById('promotedTo').value = existingResults.promotedTo;
    }
    
    if (existingResults.nextTermBegins) document.getElementById('nextTermBegins').value = existingResults.nextTermBegins;
    
    // Fill bills data
    if (existingResults.bills) {
        document.getElementById('schoolFees').value = existingResults.bills.schoolFees || 0;
        document.getElementById('arrears').value = existingResults.bills.arrears || 0;
        document.getElementById('motivationalFees').value = existingResults.bills.motivationalFees || 0;
        document.getElementById('maintenanceFees').value = existingResults.bills.maintenanceFees || 0;
        document.getElementById('firstAid').value = existingResults.bills.firstAid || 0;
        calculateBillsTotal();
    }
}

// Validate and save student results
function validateAndSave() {
    try {
        const className = currentResultsData?.studentClass;
        const isEarlyYears = ['nursery1', 'nursery2', 'kg1', 'kg2'].includes(className);
        const isCreche = className === 'creche';
        
        if (!isCreche && !isEarlyYears) {
            // Validate all scores first for non-early years classes
            if (!validateAllScores()) {
                showMessage('Please correct invalid scores before saving. Scores must be 0-50 only.', 'error');
                return;
            }
        }
        
        // Validate required fields
        if (!validateResultsForm()) {
            return;
        }
        
        // Validate next term begins date
        const nextTermDate = document.getElementById('nextTermBegins').value;
        if (!nextTermDate) {
            showMessage('Please select the Next Term Begins date.', 'error');
            return;
        }
        
        // Validate promotion selection
        const promotedTo = document.getElementById('promotedTo').value;
        if (promotedTo && promotedTo !== '') {
            const currentClass = currentResultsData.studentClass;
            const nextClass = getNextClass(currentClass);
            
            // Allow repeat (empty), correct next class, or graduated for JHS 3
            if (promotedTo !== nextClass && 
                !(currentClass === 'jhs3' && promotedTo === 'graduated')) {
                showMessage(`Invalid promotion selection. ${getClassDisplayName(currentClass)} students can only be promoted to ${nextClass ? getClassDisplayName(nextClass) : 'graduated'}.`, 'error');
                return;
            }
        }
        
        // If all validations pass, proceed with save
        saveStudentResults();
        
    } catch (error) {
        console.error('Error validating and saving:', error);
        showMessage('Error validating results: ' + error.message, 'error');
    }
}

// Validate results form
function validateResultsForm() {
    const className = currentResultsData.studentClass;
    const isCreche = className === 'creche';
    const isEarlyYears = ['nursery1', 'nursery2', 'kg1', 'kg2'].includes(className);
    
    if (isCreche || isEarlyYears) {
        // For creche and early years, check if at least one subject has grade selected
        const subjectInputs = document.querySelectorAll('input[type="radio"]:checked');
        if (subjectInputs.length === 0) {
            showMessage('Please select grades for at least one learning area.', 'error');
            return false;
        }
    } else {
        // For other classes, check if subjects have scores
        const classScoreInputs = document.querySelectorAll('.class-score');
        let hasScores = false;
        
        classScoreInputs.forEach(input => {
            if (input.value && parseFloat(input.value) > 0) {
                hasScores = true;
            }
        });
        
        if (!hasScores) {
            showMessage('Please enter scores for at least one subject.', 'error');
            return false;
        }
    }
    
    return true;
}

// Collect results data from form
function collectResultsData() {
    const className = currentResultsData.studentClass;
    const isCreche = className === 'creche';
    const isEarlyYears = ['nursery1', 'nursery2', 'kg1', 'kg2'].includes(className);
    
    // Get subjects
    const subjects = [];
    
    if (isCreche || isEarlyYears) {
        // For creche and early years: collect VG/G/NH grades
        const subjectNames = getSubjectsForClass(className);
        
        subjectNames.forEach((subjectName, index) => {
            if (!isHeading(subjectName)) { // Skip headings for creche
                const selectedGrade = document.querySelector(`input[name="subject_${index}"]:checked`);
                if (selectedGrade) {
                    subjects.push({
                        name: subjectName,
                        grade: selectedGrade.value
                    });
                }
            }
        });
    } else {
        // For other classes: collect scores
        const subjectNames = getSubjectsForClass(className);
        subjectNames.forEach((subjectName, index) => {
            const classScoreInput = document.querySelector(`.class-score[data-index="${index}"]`);
            const examScoreInput = document.querySelector(`.exam-score[data-index="${index}"]`);
            const totalScoreInput = document.querySelector(`.total-score[data-index="${index}"]`);
            const remarksInput = document.querySelector(`.subject-remarks[data-index="${index}"]`);
            
            const classScore = parseFloat(classScoreInput?.value) || 0;
            const examScore = parseFloat(examScoreInput?.value) || 0;
            
            if (classScore > 0 || examScore > 0) {
                subjects.push({
                    name: subjectName,
                    classScore: classScore,
                    examScore: examScore,
                    totalScore: parseFloat(totalScoreInput?.value) || 0,
                    remarks: remarksInput?.value || ''
                });
            }
        });
    }
    
    // Collect bills data
    const billsData = {
        schoolFees: parseFloat(document.getElementById('schoolFees').value) || 0,
        arrears: parseFloat(document.getElementById('arrears').value) || 0,
        motivationalFees: parseFloat(document.getElementById('motivationalFees').value) || 0,
        maintenanceFees: parseFloat(document.getElementById('maintenanceFees').value) || 0,
        firstAid: parseFloat(document.getElementById('firstAid').value) || 0,
        total: parseFloat(document.getElementById('billsTotal').value) || 0
    };
    
    // Collect other data
    const resultsData = {
        ...currentResultsData,
        subjects: subjects,
        attendance: document.getElementById('attendanceDays').value,
        totalDays: document.getElementById('totalDays').value,
        conduct: document.getElementById('conduct').value,
        attitude: document.getElementById('attitude').value,
        interest: document.getElementById('interest').value,
        teacherRemarks: document.getElementById('teacherRemarks').value,
        headTeacherRemarks: document.getElementById('headTeacherRemarks').value,
        promotedTo: document.getElementById('promotedTo').value,
        nextTermBegins: document.getElementById('nextTermBegins').value,
        bills: billsData,
        createdBy: currentTeacherUser.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    return resultsData;
}

// Save student results
async function saveStudentResults() {
    try {
        // Validate all scores first (for non-early years)
        const className = currentResultsData?.studentClass;
        const isEarlyYears = ['nursery1', 'nursery2', 'kg1', 'kg2'].includes(className);
        const isCreche = className === 'creche';
        
        if (!isCreche && !isEarlyYears) {
            if (!validateAllScores()) {
                showMessage('Please correct invalid scores before saving. Scores must be 0-50 only.', 'error');
                return;
            }
        }
        
        // Validate required fields
        if (!validateResultsForm()) {
            return;
        }
        
        // Validate next term begins date
        const nextTermDate = document.getElementById('nextTermBegins').value;
        if (!nextTermDate) {
            showMessage('Please select the Next Term Begins date.', 'error');
            return;
        }
        
        // Collect results data
        const resultsData = collectResultsData();
        
        // Show confirmation modal
        document.getElementById('confirmStudentName').textContent = resultsData.studentName;
        document.getElementById('confirmStudentClass').textContent = getClassDisplayName(resultsData.studentClass);
        document.getElementById('confirmAcademicYear').textContent = resultsData.academicYear;
        document.getElementById('confirmTerm').textContent = resultsData.term;
        document.getElementById('confirmPromotedTo').textContent = resultsData.promotedTo ? 
            getClassDisplayName(resultsData.promotedTo) : 'Same Class';
        
        document.getElementById('confirmSaveModal').style.display = 'flex';
        
    } catch (error) {
        console.error('Error preparing save:', error);
        showMessage('Error preparing to save: ' + error.message, 'error');
    }
}

// Final save with promotion logic
async function finalSaveResults() {
    try {
        document.getElementById('loadingOverlay').style.display = 'flex';
        
        const resultsData = collectResultsData();
        
        // Calculate positions before saving (for non-early years)
        const className = resultsData.studentClass;
        const isEarlyYears = ['nursery1', 'nursery2', 'kg1', 'kg2'].includes(className);
        const isCreche = className === 'creche';
        
        let resultsWithPositions = resultsData;
        
        if (!isCreche && !isEarlyYears) {
            // Only calculate positions for Basic 1 and above
            resultsWithPositions = await calculateSubjectPositions(resultsData);
        }
        
        let saveResult;
        if (resultsWithPositions.existingResultId) {
            // Update existing result
            const { existingResultId, ...updateData } = resultsWithPositions;
            saveResult = await db.collection('results').doc(existingResultId).update(updateData);
            showMessage(`Results updated successfully for ${resultsWithPositions.studentName}!`, 'success');
        } else {
            // Create new result
            const { existingResultId, ...newData } = resultsWithPositions;
            saveResult = await db.collection('results').add(newData);
            showMessage(`Results saved successfully for ${resultsWithPositions.studentName}!`, 'success');
        }
        
        // Close modal
        closeModal('confirmSaveModal');
        document.getElementById('loadingOverlay').style.display = 'none';
        
        // Update student class if promoted
        if (resultsWithPositions.promotedTo && resultsWithPositions.promotedTo !== resultsWithPositions.studentClass) {
            await updateStudentClass(resultsWithPositions.studentId, resultsWithPositions.promotedTo);
            
            // Show promotion message
            const currentClassDisplay = getClassDisplayName(resultsWithPositions.studentClass);
            const promotedClassDisplay = getClassDisplayName(resultsWithPositions.promotedTo);
            showMessage(`${resultsWithPositions.studentName} promoted from ${currentClassDisplay} to ${promotedClassDisplay}`, 'success');
        }
        
        // Clear form
        clearResultsForm();
        
        // Load recent results
        await loadRecentResults();
        
    } catch (error) {
        console.error('Error saving results:', error);
        document.getElementById('loadingOverlay').style.display = 'none';
        showMessage('Error saving results: ' + error.message, 'error');
    }
}

// Update student class when promoted
async function updateStudentClass(studentId, newClass) {
    try {
        await db.collection('students').doc(studentId).update({
            class: newClass,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log(`Student ${studentId} promoted to ${newClass}`);
        
    } catch (error) {
        console.error('Error updating student class:', error);
    }
}

// Load recent results
async function loadRecentResults() {
    try {
        if (!currentTeacherUser) return;
        
        const tableBody = document.getElementById('recentResultsTable');
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Loading recent results...
                </td>
            </tr>
        `;
        
        // Get recent results entered by this teacher
        const snapshot = await db.collection('results')
            .where('createdBy', '==', currentTeacherUser.uid)
            .orderBy('createdAt', 'desc')
            .limit(10)
            .get();
        
        let tableHTML = '';
        let count = 0;
        
        snapshot.forEach(doc => {
            const result = doc.data();
            count++;
            
            const date = result.createdAt ? 
                new Date(result.createdAt.seconds * 1000).toLocaleDateString() : '-';
            
            tableHTML += `
                <tr>
                    <td>${date}</td>
                    <td>${result.studentName}</td>
                    <td><span class="badge">${getClassDisplayName(result.studentClass)}</span></td>
                    <td>${result.term}</td>
                    <td>
                        <span class="badge success">Saved</span>
                    </td>
                    <td>
                        <button class="btn-outline btn-sm" onclick="editResult('${doc.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-outline btn-sm" onclick="viewResult('${doc.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        });
        
        if (count === 0) {
            tableHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        <i class="fas fa-inbox"></i>
                        <p>No results entered yet.</p>
                    </td>
                </tr>
            `;
        }
        
        tableBody.innerHTML = tableHTML;
        
    } catch (error) {
        console.error('Error loading recent results:', error);
        document.getElementById('recentResultsTable').innerHTML = `
            <tr>
                <td colspan="6" class="text-center error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Error loading recent results.</p>
                </td>
            </tr>
        `;
    }
}

// Edit existing result
async function editResult(resultId) {
    try {
        const resultDoc = await db.collection('results').doc(resultId).get();
        if (resultDoc.exists) {
            const result = resultDoc.data();
            
            // Set form values
            document.getElementById('academicYear').value = result.academicYear;
            document.getElementById('term').value = result.term;
            document.getElementById('selectedClass').value = result.studentClass;
            
            // Load students for class and select the right student
            await loadStudentsForClass(result.studentClass);
            
            // Wait a moment for students to load, then select the student
            setTimeout(() => {
                document.getElementById('selectedStudent').value = result.studentId;
                
                // Load the student with existing data
                currentResultsData = {
                    ...result,
                    existingResultId: resultId
                };
                
                // Generate form with existing data
                loadStudentForResults();
                
                showMessage(`Loading existing results for editing...`, 'info');
            }, 1000);
        }
    } catch (error) {
        console.error('Error editing result:', error);
        showMessage('Error loading result for editing: ' + error.message, 'error');
    }
}

// View result
async function viewResult(resultId) {
    try {
        const resultDoc = await db.collection('results').doc(resultId).get();
        if (resultDoc.exists) {
            const result = resultDoc.data();
            
            // Display result in a modal or new page
            showMessage(`Viewing results for ${result.studentName} - ${result.term} ${result.academicYear}`, 'info');
            
            // You can implement a detailed view modal here
        }
    } catch (error) {
        console.error('Error viewing result:', error);
        showMessage('Error viewing result: ' + error.message, 'error');
    }
}

// Save and print
async function saveAndPrint() {
    await validateAndSave();
}

// Clear selections
function clearSelections() {
    document.getElementById('academicYear').value = '';
    document.getElementById('term').value = '';
    document.getElementById('selectedClass').value = '';
    document.getElementById('selectedStudent').innerHTML = '<option value="">Select Student</option>';
    document.getElementById('classLevelDisplay').value = '';
    document.getElementById('resultsEntrySection').style.display = 'none';
    currentResultsData = null;
}

// Clear results form
function clearResultsForm() {
    // Clear form inputs
    document.getElementById('attendanceDays').value = '';
    document.getElementById('totalDays').value = '';
    document.getElementById('conduct').value = '';
    document.getElementById('attitude').value = '';
    document.getElementById('interest').value = '';
    document.getElementById('teacherRemarks').value = '';
    document.getElementById('headTeacherRemarks').value = '';
    document.getElementById('promotedTo').value = '';
    document.getElementById('nextTermBegins').value = '';
    
    // Clear bills
    document.getElementById('schoolFees').value = '';
    document.getElementById('arrears').value = '';
    document.getElementById('motivationalFees').value = '';
    document.getElementById('maintenanceFees').value = '';
    document.getElementById('firstAid').value = '';
    document.getElementById('billsTotal').value = '0.00';
    
    // Clear subjects
    const container = document.getElementById('subjectsContainer');
    container.innerHTML = '<div class="text-center"><p>Select a student first to load subjects</p></div>';
    
    // Hide form
    document.getElementById('resultsEntrySection').style.display = 'none';
    
    // Reset current data
    currentResultsData = null;
    
    // Reset validation status
    const statusElement = document.getElementById('validationStatus');
    if (statusElement) {
        statusElement.innerHTML = `
            <i class="fas fa-check-circle" style="color: #4CAF50;"></i>
            <span>All scores are valid</span>
        `;
        statusElement.style.color = '#4CAF50';
    }
    
    const summaryElement = document.getElementById('validationSummary');
    if (summaryElement) {
        summaryElement.style.display = 'none';
    }
    
    showMessage('Form cleared. Ready for next entry.', 'info');
}

// Calculate bills total
function calculateBillsTotal() {
    const schoolFees = parseFloat(document.getElementById('schoolFees').value) || 0;
    const arrears = parseFloat(document.getElementById('arrears').value) || 0;
    const motivationalFees = parseFloat(document.getElementById('motivationalFees').value) || 0;
    const maintenanceFees = parseFloat(document.getElementById('maintenanceFees').value) || 0;
    const firstAid = parseFloat(document.getElementById('firstAid').value) || 0;
    
    const total = schoolFees + arrears + motivationalFees + maintenanceFees + firstAid;
    document.getElementById('billsTotal').value = total.toFixed(2);
}

// Go back to edit from preview
function goBackToEdit() {
    document.getElementById('previewSection').style.display = 'none';
    document.getElementById('resultsEntrySection').style.display = 'block';
}

// Confirm save from preview
function confirmSaveResults() {
    saveStudentResults();
}

// Setup event listeners
function setupResultsEventListeners() {
    // Class selection change
    document.getElementById('selectedClass').addEventListener('change', function() {
        if (this.value) {
            loadStudentsForClass(this.value);
        } else {
            document.getElementById('selectedStudent').innerHTML = '<option value="">Select Student</option>';
            document.getElementById('classLevelDisplay').value = '';
        }
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
}

// ============================================
// SCORE VALIDATION FUNCTIONS
// ============================================

// Validate score input in real-time
function validateScore(input, index, scoreType) {
    const value = parseFloat(input.value);
    const errorElement = document.getElementById(`${scoreType}-error-${index}`);
    
    // Clear previous error
    if (errorElement) {
        errorElement.style.display = 'none';
        errorElement.textContent = '';
    }
    input.style.borderColor = '';
    
    // Check if value is provided
    if (input.value === '' || isNaN(value)) {
        if (input.value !== '') { // Only show error if something is entered but invalid
            showScoreError(input, errorElement, 'Please enter a valid number');
        }
        calculateSubjectTotal(index); // Still calculate total
        return false;
    }
    
    // Check if value is within range (0-50)
    if (value < 0 || value > 50) {
        showScoreError(input, errorElement, 'Score must be between 0 and 50');
        return false;
    }
    
    // Check decimal places (allow up to 1 decimal place)
    const decimalPlaces = (input.value.split('.')[1] || '').length;
    if (decimalPlaces > 1) {
        showScoreError(input, errorElement, 'Maximum 1 decimal place allowed');
        return false;
    }
    
    // Valid score - calculate total
    calculateSubjectTotal(index);
    return true;
}

// Enforce maximum score on blur
function enforceMaxScore(input, maxScore) {
    const value = parseFloat(input.value);
    
    if (!isNaN(value) && value > maxScore) {
        input.value = maxScore;
        calculateSubjectTotal(parseInt(input.getAttribute('data-index')));
    }
}

// Show score error
function showScoreError(input, errorElement, message) {
    input.style.borderColor = '#f44336';
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }
}

// Validate all scores before saving
function validateAllScores() {
    const classScoreInputs = document.querySelectorAll('.class-score');
    const examScoreInputs = document.querySelectorAll('.exam-score');
    let isValid = true;
    
    // Check class scores
    classScoreInputs.forEach((input, index) => {
        if (input.value !== '' && !validateScore(input, index, 'class')) {
            isValid = false;
        }
    });
    
    // Check exam scores
    examScoreInputs.forEach((input, index) => {
        if (input.value !== '' && !validateScore(input, index, 'exam')) {
            isValid = false;
        }
    });
    
    return isValid;
}

// Calculate subject total
function calculateSubjectTotal(index) {
    const classScoreInput = document.querySelector(`.class-score[data-index="${index}"]`);
    const examScoreInput = document.querySelector(`.exam-score[data-index="${index}"]`);
    const totalScoreInput = document.querySelector(`.total-score[data-index="${index}"]`);
    const remarksInput = document.querySelector(`.subject-remarks[data-index="${index}"]`);
    
    if (!classScoreInput || !examScoreInput || !totalScoreInput || !remarksInput) return;
    
    const classScore = parseFloat(classScoreInput.value) || 0;
    const examScore = parseFloat(examScoreInput.value) || 0;
    const totalScore = classScore + examScore;
    
    // Validate total doesn't exceed 100 (shouldn't happen with proper validation)
    if (totalScore > 100) {
        totalScoreInput.value = 100;
        remarksInput.value = 'Error: Score exceeds maximum';
        return;
    }
    
    // Update total score
    totalScoreInput.value = totalScore.toFixed(1);
    
    // Calculate and update remarks
    const remarks = getRemarksForScore(totalScore);
    remarksInput.value = remarks;
}

// Get remarks for score
function getRemarksForScore(score) {
    if (score >= 80) return 'Excellent';
    if (score >= 70) return 'Very Good';
    if (score >= 60) return 'Good';
    if (score >= 50) return 'Credit';
    if (score >= 40) return 'Pass';
    if (score >= 30) return 'Weak';
    return 'Fail';
}

// Real-time validation status update
function updateValidationStatus() {
    const statusElement = document.getElementById('validationStatus');
    const summaryElement = document.getElementById('validationSummary');
    const errorsList = document.getElementById('validationErrors');
    
    if (!statusElement || !summaryElement || !errorsList) return;
    
    // Check all scores
    const invalidScores = [];
    const classScoreInputs = document.querySelectorAll('.class-score');
    const examScoreInputs = document.querySelectorAll('.exam-score');
    
    classScoreInputs.forEach((input, index) => {
        if (input.value !== '' && !validateScore(input, index, 'class')) {
            invalidScores.push(`Class score for subject ${index + 1} is invalid`);
        }
    });
    
    examScoreInputs.forEach((input, index) => {
        if (input.value !== '' && !validateScore(input, index, 'exam')) {
            invalidScores.push(`Exam score for subject ${index + 1} is invalid`);
        }
    });
    
    // Check next term date
    const nextTermDate = document.getElementById('nextTermBegins').value;
    if (!nextTermDate) {
        invalidScores.push('Next Term Begins date is required');
    }
    
    // Update UI
    if (invalidScores.length === 0) {
        statusElement.innerHTML = `
            <i class="fas fa-check-circle" style="color: #4CAF50;"></i>
            <span>All scores are valid (0-50 range)</span>
        `;
        statusElement.style.color = '#4CAF50';
        summaryElement.style.display = 'none';
    } else {
        statusElement.innerHTML = `
            <i class="fas fa-exclamation-triangle" style="color: #f44336;"></i>
            <span>${invalidScores.length} validation error(s)</span>
        `;
        statusElement.style.color = '#f44336';
        
        // Show errors list
        errorsList.innerHTML = invalidScores.map(error => 
            `<li>${error}</li>`
        ).join('');
        summaryElement.style.display = 'block';
    }
}

// Update validation status on input
function setupValidationListeners() {
    // Listen to all score inputs
    document.querySelectorAll('.class-score, .exam-score').forEach(input => {
        input.addEventListener('input', updateValidationStatus);
        input.addEventListener('blur', updateValidationStatus);
    });
    
    // Listen to date input
    const nextTermInput = document.getElementById('nextTermBegins');
    if (nextTermInput) {
        nextTermInput.addEventListener('change', updateValidationStatus);
        nextTermInput.addEventListener('input', updateValidationStatus);
    }
    
    // Initial status check
    updateValidationStatus();
}

// Export functions for use in HTML
window.initializeEnterResultsPage = initializeEnterResultsPage;
window.loadStudentForResults = loadStudentForResults;
window.saveStudentResults = saveStudentResults;
window.finalSaveResults = finalSaveResults;
window.saveAndPrint = saveAndPrint;
window.clearSelections = clearSelections;
window.clearResultsForm = clearResultsForm;
window.loadRecentResults = loadRecentResults;
window.editResult = editResult;
window.viewResult = viewResult;
window.goBackToEdit = goBackToEdit;
window.confirmSaveResults = confirmSaveResults;
window.calculateSubjectTotal = calculateSubjectTotal;
window.calculateBillsTotal = calculateBillsTotal;
window.closeModal = closeModal;

// Validation functions
window.validateScore = validateScore;
window.enforceMaxScore = enforceMaxScore;
window.validateAndSave = validateAndSave;
window.getClassDisplayName = getClassDisplayName; // NEW: Export for HTML use