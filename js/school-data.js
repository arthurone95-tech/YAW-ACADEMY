// ============================================
// SCHOOL-DATA.JS - SINGLE SOURCE OF TRUTH
// ============================================
// Central definitions for class levels, promotion rules, subjects and
// grading used across the dashboards and results system.
// Load AFTER firebase-config.js and BEFORE the page-specific dashboard and
// results scripts.
// ============================================

// Class levels in promotion order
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

// Promotion flow (next class in the sequence)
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

// Display name for a class value
function getClassDisplayName(classValue) {
    const classObj = classLevels.find(c => c.value === classValue);
    return classObj ? classObj.label : classValue.toUpperCase();
}

// Alias used in some screens
function getClassLabel(classValue) {
    return getClassDisplayName(classValue);
}

// Next class a student is promoted to
function getNextClass(currentClass) {
    return promotionFlow[currentClass] || null;
}

// Class category helpers
function isCrecheClass(className) {
    return className === 'creche';
}

function isEarlyYearsClass(className) {
    return ['nursery1', 'nursery2', 'kg1', 'kg2'].includes(className);
}

function isPrimaryClass(className) {
    return String(className || '').startsWith('basic');
}

function isJHSClass(className) {
    return String(className || '').startsWith('jhs');
}

// ============================================
// SUBJECT LISTS BY CLASS LEVEL
// ============================================

// Creche: developmental criteria with section headings (not selectable)
const CRECHE_SUBJECTS = [
    'PRACTICAL',
    'Fine Motor Skills', 'Care of Others', 'Care of Environment',
    'Grace Courtesy and Component',
    'HEALTH',
    'Wears Clean Clothes', 'Good Control of Bladder',
    'Attends Toilet at Acceptable Places and Times',
    'Eats Tidily and Independently', 'Washes and Cleans Hands',
    'EMOTION AND SOCIAL DEVELOPMENT',
    'Remains Cheerful', 'Mixes With Others and Show Co-Operation',
    'Shows Confidence During Different Situations', 'Shows Aggression',
    'Takes Responsibility and Indicates Self-Discipline',
    'COGNITIVE AND LANGUAGE DEVELOPMENT',
    'Concentration-Follows Activity to Conclusion',
    'Can Recite Rhymes and Recall Stories', 'Tell Name, Sex, Age and Common Objects',
    'Solves Simple Puzzles', 'Can compare Lengths and Heights',
    'Can Identify and Pair Objects That Are The Same',
    'Scribbles and Write the Numerals from .............To ............',
    'Scribble / Write Letters of The Alphabets', 'Describe Pictures',
    'Can Count from ...........To.....',
    'Sorts and Group Objects According to Colour, Size, Texture, Shapes, Kinds, Etc.',
    'MUSIC, ART AND CREATIVITY',
    'Enjoys Music, Dancing Dramatization, Modeling and Moulding',
    'Can Draw Man With Three Parts and Enjoys Colouring',
    'ENVIRONMENTAL STUDIES (ORAL)',
    'Can Mention Sources of Water', 'Can Mention Uses of Water',
    'Can Mention Items Used for Keeping the Environment Clean',
    'Can Identify Parts of The Body', 'Can State Some Functions of The Parts of The Body'
];

// Nursery 1 and 2 share the same learning areas
const NURSERY_SUBJECTS = [
    'Language Arts',
    'Numeracy',
    'Creative Arts',
    'Physical Development',
    'Environmental Studies',
    'Social Skills',
    'Music & Movement'
];

// Kindergarten 1
const KG1_SUBJECTS = [
    'English Language',
    'Mathematics',
    'Science',
    'Creative Arts',
    'Our World Our People',
    'Physical Education',
    'Ghanaian Language'
];

// Kindergarten 2 (adds Religious & Moral Education)
const KG2_SUBJECTS = [
    'English Language',
    'Mathematics',
    'Science',
    'Creative Arts',
    'Our World Our People',
    'Physical Education',
    'Ghanaian Language',
    'Religious & Moral Education'
];

// Lower primary (Basic 1 - Basic 3) share the same subjects
const LOWER_PRIMARY_SUBJECTS = [
    'English Language',
    'Mathematics',
    'Science',
    'Social Studies',
    'Ghanaian Language',
    'Religious & Moral Education',
    'Creative Arts',
    'Physical Education'
];

// Upper primary (Basic 5 - Basic 6) add French and ICT.
// Basic 4 is grouped with lower primary and also adds French.
const UPPER_PRIMARY_SUBJECTS = [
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
];

// JHS (Basic 7 - Basic 9) share the same subjects
const JHS_SUBJECTS = [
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
];

// Get subjects based on class level
function getSubjectsForClass(studentClass) {
    if (isCrecheClass(studentClass)) {
        return CRECHE_SUBJECTS.slice();
    }
    if (studentClass === 'nursery1' || studentClass === 'nursery2') {
        return NURSERY_SUBJECTS.slice();
    }
    if (studentClass === 'kg1') {
        return KG1_SUBJECTS.slice();
    }
    if (studentClass === 'kg2') {
        return KG2_SUBJECTS.slice();
    }
    if (studentClass === 'basic1' || studentClass === 'basic2' || studentClass === 'basic3') {
        return LOWER_PRIMARY_SUBJECTS.slice();
    }
    if (studentClass === 'basic4') {
        // Lower primary subjects + French
        return LOWER_PRIMARY_SUBJECTS.concat(['French']);
    }
    if (studentClass === 'basic5' || studentClass === 'basic6') {
        return UPPER_PRIMARY_SUBJECTS.slice();
    }
    if (isJHSClass(studentClass)) {
        return JHS_SUBJECTS.slice();
    }
    return LOWER_PRIMARY_SUBJECTS.slice();
}

// Check if a subject entry is a creche section heading
function isHeading(item) {
    const headings = [
        'PRACTICAL',
        'HEALTH',
        'EMOTION AND SOCIAL DEVELOPMENT',
        'COGNITIVE AND LANGUAGE DEVELOPMENT',
        'MUSIC, ART AND CREATIVITY',
        'ENVIRONMENTAL STUDIES (ORAL)'
    ];
    return headings.includes(item);
}

// Map display names to database names (for saving creche data)
const CRECHE_DISPLAY_TO_DB = {
    'Scribbles and Write the Numerals from .............To ............': 'Scribbles and Write the Numerals',
    'Can Count from ...........To.....': 'Can Count',
    'Sorts and Group Objects According to Colour, Size, Texture, Shapes, Kinds, Etc.': 'Sorts and Group Objects'
};

// Map database names back to display names
const CRECHE_DB_TO_DISPLAY = Object.keys(CRECHE_DISPLAY_TO_DB).reduce((map, display) => {
    map[CRECHE_DISPLAY_TO_DB[display]] = display;
    return map;
}, {});

function displayNameToDbName(displayName) {
    return CRECHE_DISPLAY_TO_DB[displayName] || displayName;
}

function dbNameToDisplayName(dbName) {
    return CRECHE_DB_TO_DISPLAY[dbName] || dbName;
}

// ============================================
// GRADING & REMARKS
// ============================================

// Remarks for scored results (Primary and JHS). Matches the grading table
// printed on official report cards.
function getRemarksForScore(score) {
    if (score >= 80) return 'High Proficiency';
    if (score >= 70) return 'Proficiency';
    if (score >= 50) return 'Approaching Proficiency';
    return 'Emerging';
}

// Grade for Creche and Early Years (VG / G / NH)
function getGradeForScore(value) {
    if (value >= 2) return 'VG';
    if (value >= 1) return 'G';
    return 'NH';
}

// Total score from class and exam scores
function calculateTotalScore(classScore, examScore) {
    return Math.round(classScore + examScore);
}

// ============================================
// CLASS POSITIONS
// ============================================

// Convert a number into an ordinal string (1st, 2nd, 3rd, ...)
function getOrdinal(n) {
    const value = Number(n);
    if (!Number.isFinite(value) || value <= 0) return String(value || 0);
    const mod100 = value % 100;
    const mod10 = value % 10;
    if (mod10 === 1 && mod100 !== 11) return value + 'st';
    if (mod10 === 2 && mod100 !== 12) return value + 'nd';
    if (mod10 === 3 && mod100 !== 13) return value + 'rd';
    return value + 'th';
}

// Rank result entries within a class using standard competition ranking
// (equal scores share the same position). Mutates each entry in place:
//   - entry.subjects[*].position / .positionDisplay (per-subject rank)
//   - entry.positionInClass / .positionDisplay    (overall rank by total)
// Entry shape: { studentId, studentName, subjects: [{ name, totalScore }] }
function computeClassPositions(entries) {
    const list = Array.isArray(entries) ? entries : [];

    const subjectNames = [];
    list.forEach(entry => {
        (entry.subjects || []).forEach(subject => {
            if (subject && subject.name && !subjectNames.includes(subject.name)) {
                subjectNames.push(subject.name);
            }
        });
    });

    const subjectScores = {};
    const overallList = [];

    list.forEach(entry => {
        const subjects = entry.subjects || [];
        let overallTotal = 0;

        subjectNames.forEach(name => {
            const subject = subjects.find(s => s && s.name === name);
            const score = subject ? (parseFloat(subject.totalScore) || 0) : 0;
            if (!subjectScores[name]) subjectScores[name] = [];
            subjectScores[name].push({ entry, score });
            overallTotal += score;
        });

        overallList.push({ entry, score: overallTotal });
    });

    // Per-subject positions
    subjectNames.forEach(name => {
        const scored = subjectScores[name].sort((a, b) => b.score - a.score);
        let rank = 1;
        let lastScore = null;
        scored.forEach((item, index) => {
            if (lastScore !== null && item.score < lastScore) {
                rank = index + 1;
            }
            const subject = (item.entry.subjects || []).find(s => s && s.name === name);
            if (subject) {
                subject.position = rank;
                subject.positionDisplay = getOrdinal(rank);
            }
            lastScore = item.score;
        });
    });

    // Overall positions (sum of subject totals)
    overallList.sort((a, b) => b.score - a.score);
    let overallRank = 1;
    let lastOverall = null;
    overallList.forEach((item, index) => {
        if (lastOverall !== null && item.score < lastOverall) {
            overallRank = index + 1;
        }
        const entry = item.entry;
        entry.positionInClass = getOrdinal(overallRank);
        entry.positionDisplay = getOrdinal(overallRank);
        lastOverall = item.score;
    });

    return list;
}

// Enrich a result with class positions computed on the fly from sibling
// results. Used for report cards that predate stored positions. Requires
// the global db instance (firebase-config.js) to be loaded first.
async function enrichResultWithPositions(result) {
    try {
        if (!result || isCrecheClass(result.studentClass) || isEarlyYearsClass(result.studentClass)) {
            return result;
        }
        if (result.positionDisplay && result.positionInClass) {
            return result;
        }

        const className = result.studentClass;
        const academicYear = result.academicYear;
        const term = result.term;
        if (!className || !academicYear || !term) return result;

        const snapshot = await db.collection('results')
            .where('studentClass', '==', className)
            .where('academicYear', '==', academicYear)
            .where('term', '==', term)
            .get();

        const entries = [];
        snapshot.forEach(doc => {
            if (result.id && doc.id === result.id) return;
            const data = doc.data();
            if (data.studentId === result.studentId) return;
            entries.push({
                studentId: data.studentId,
                studentName: data.studentName,
                subjects: data.subjects || []
            });
        });

        entries.push({
            studentId: result.studentId,
            studentName: result.studentName,
            subjects: result.subjects || []
        });

        const withPositions = computeClassPositions(entries);
        const current = withPositions.find(e => e.studentId === result.studentId);
        if (current) {
            result.positionInClass = current.positionInClass;
            result.positionDisplay = current.positionDisplay;
        }

        return result;
    } catch (error) {
        console.warn('Could not calculate class position:', error.message);
        return result;
    }
}

// ============================================
// EXPORTS
// ============================================
// Exposed globally so the existing page scripts can keep using them.
window.classLevels = classLevels;
window.promotionFlow = promotionFlow;
window.getClassDisplayName = getClassDisplayName;
window.getClassLabel = getClassLabel;
window.getNextClass = getNextClass;
window.isCrecheClass = isCrecheClass;
window.isEarlyYearsClass = isEarlyYearsClass;
window.isPrimaryClass = isPrimaryClass;
window.isJHSClass = isJHSClass;
window.getSubjectsForClass = getSubjectsForClass;
window.isHeading = isHeading;
window.displayNameToDbName = displayNameToDbName;
window.dbNameToDisplayName = dbNameToDisplayName;
window.getRemarksForScore = getRemarksForScore;
window.getGradeForScore = getGradeForScore;
window.calculateTotalScore = calculateTotalScore;
window.getOrdinal = getOrdinal;
window.computeClassPositions = computeClassPositions;
window.enrichResultWithPositions = enrichResultWithPositions;