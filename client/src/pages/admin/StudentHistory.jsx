import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import Sidebar from '../../components/common/Sidebar';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { adminUsersAPI, adminAcademicAPI, moodAPI, quizAPI, journalAPI } from '../../services/api';
import { 
  User, ChevronRight, TrendingUp, FileText, MessageCircle, Calendar, Search,
  GraduationCap, Hash, Building, Clock, BookOpen, Users, Filter
} from 'lucide-react';

export default function StudentHistory() {
  const { user } = useApp();
  const toast = useToast();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterYear, setFilterYear] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      fetchStudentData(selectedStudent._id);
    }
  }, [selectedStudent]);

  const fetchInitialData = async () => {
    try {
      const [studentsRes, deptsRes] = await Promise.all([
        adminUsersAPI.getAll(),
        adminAcademicAPI.getDepartments()
      ]);
      setStudents(studentsRes.data.filter(u => u.role === 'student'));
      setDepartments(deptsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentData = async (studentId) => {
    try {
      const [enrollmentRes, moodRes, quizRes, journalRes] = await Promise.all([
        adminAcademicAPI.getStudentEnrollments(studentId),
        moodAPI.getAll(studentId),
        quizAPI.getAll(studentId),
        journalAPI.getAll(studentId)
      ]);

      const moodEntries = moodRes.data || [];
      const avgMood = moodEntries.length > 0
        ? (moodEntries.reduce((sum, m) => sum + m.mood, 0) / moodEntries.length).toFixed(1)
        : 'N/A';
      const currentStreak = moodEntries[0]?.streak || 0;

      const student = students.find(s => s._id === studentId);

      setStudentData({
        academic: {
          department: student?.department,
          rollNumber: student?.rollNumber,
          programType: student?.programType,
          academicYear: student?.academicYear,
          semester: student?.semester,
          section: student?.section,
          batch: student?.batch,
          enrollments: enrollmentRes.data
        },
        moods: moodEntries.slice(0, 14),
        quizzes: quizRes.data || [],
        journals: journalRes.data || [],
        stats: {
          totalMoods: moodEntries.length,
          totalQuizzes: (quizRes.data || []).length,
          totalJournals: (journalRes.data || []).length,
          avgMood,
          currentStreak
        }
      });
    } catch (error) {
      console.error('Error fetching student data:', error);
    }
  };

  const getMoodEmoji = (mood) => {
    if (!mood) return '😶';
    if (mood >= 5) return '😄';
    if (mood >= 4) return '🙂';
    if (mood >= 3) return '😐';
    if (mood >= 2) return '😔';
    return '😢';
  };

  const getSeverityColor = (severity) => {
    if (!severity) return 'bg-gray-100 text-gray-600';
    if (severity === 'minimal' || severity === 'mild') return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
    if (severity === 'moderate') return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
    return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
  };

  const filteredStudents = students.filter(s => {
    const matchSearch = s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.email?.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNumber?.toLowerCase().includes(search.toLowerCase());
    const matchDept = !filterDept || s.department?._id === filterDept || s.department === filterDept;
    const matchYear = !filterYear || s.academicYear === parseInt(filterYear);
    return matchSearch && matchDept && matchYear;
  });

  const uniqueYears = [...new Set(students.map(s => s.academicYear).filter(Boolean))].sort();

  if (loading) {
    return (
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <Navbar />
        <div className="flex">
          <Sidebar />
          <main className="flex-1 p-8 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-primary-light/20 border-t-primary-light rounded-full animate-spin" />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark transition-colors duration-300">
      <Navbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-4 lg:p-8 lg:ml-64">
          <div className="max-w-7xl mx-auto">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">Student History</h1>
                <p className="text-gray-500 dark:text-gray-400">View student activity, progress, and academic details</p>
              </div>
              <Button 
                variant="secondary" 
                icon={GraduationCap}
                onClick={() => navigate('/admin/academic')}
              >
                Academic Setup
              </Button>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-1 p-0">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search by name, email, or roll no..."
                      className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={filterDept}
                      onChange={(e) => setFilterDept(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm"
                    >
                      <option value="">All Departments</option>
                      {departments.map(d => (
                        <option key={d._id} value={d._id}>{d.name}</option>
                      ))}
                    </select>
                    <select
                      value={filterYear}
                      onChange={(e) => setFilterYear(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm"
                    >
                      <option value="">All Years</option>
                      {uniqueYears.map(y => (
                        <option key={y} value={y}>Year {y}</option>
                      ))}
                    </select>
                  </div>
                  <p className="text-xs text-gray-500">{filteredStudents.length} students found</p>
                </div>
                <div className="max-h-[500px] overflow-y-auto">
                  {filteredStudents.map(student => (
                    <div
                      key={student._id}
                      onClick={() => setSelectedStudent(student)}
                      className={`p-4 cursor-pointer border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 ${
                        selectedStudent?._id === student._id ? 'bg-primary-light/10 dark:bg-primary-dark/10' : ''
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-green-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-800 dark:text-white truncate">{student.name}</p>
                          <p className="text-xs text-gray-500 truncate">{student.email}</p>
                          <div className="flex items-center gap-2 mt-1">
                            {student.rollNumber && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-600 rounded">
                                {student.rollNumber}
                              </span>
                            )}
                            {student.department && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded truncate">
                                {student.department?.code || student.department}
                              </span>
                            )}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  ))}
                  {filteredStudents.length === 0 && (
                    <div className="p-8 text-center text-gray-500">
                      <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No students found</p>
                    </div>
                  )}
                </div>
              </Card>

              <div className="lg:col-span-2 space-y-4">
                {selectedStudent ? (
                  studentData ? (
                    <>
                      <Card>
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-4">
                            <div className="w-16 h-16 bg-gradient-to-br from-primary-light to-accent rounded-full flex items-center justify-center">
                              <span className="text-2xl text-white font-bold">
                                {selectedStudent.name?.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <h2 className="text-xl font-bold text-gray-800 dark:text-white">{selectedStudent.name}</h2>
                              <p className="text-gray-500">{selectedStudent.email}</p>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                {selectedStudent.rollNumber && (
                                  <span className="text-sm flex items-center gap-1 text-blue-600">
                                    <Hash className="w-3 h-3" /> {selectedStudent.rollNumber}
                                  </span>
                                )}
                                {selectedStudent.section && (
                                  <span className="text-sm text-gray-500">Section {selectedStudent.section}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                            <TrendingUp className="w-6 h-6 text-blue-500 mx-auto mb-1" />
                            <p className="text-2xl font-bold text-gray-800 dark:text-white">{studentData.stats.avgMood}</p>
                            <p className="text-sm text-gray-500">Avg Mood</p>
                          </div>
                          <div className="text-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-xl">
                            <FileText className="w-6 h-6 text-orange-500 mx-auto mb-1" />
                            <p className="text-2xl font-bold text-gray-800 dark:text-white">{studentData.stats.currentStreak}</p>
                            <p className="text-sm text-gray-500">Day Streak</p>
                          </div>
                          <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
                            <MessageCircle className="w-6 h-6 text-purple-500 mx-auto mb-1" />
                            <p className="text-2xl font-bold text-gray-800 dark:text-white">{studentData.stats.totalQuizzes}</p>
                            <p className="text-sm text-gray-500">Quizzes</p>
                          </div>
                          <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
                            <FileText className="w-6 h-6 text-green-500 mx-auto mb-1" />
                            <p className="text-2xl font-bold text-gray-800 dark:text-white">{studentData.stats.totalJournals}</p>
                            <p className="text-sm text-gray-500">Journals</p>
                          </div>
                        </div>
                      </Card>

                      <Card title="Academic Information" icon={GraduationCap}>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                              <Building className="w-5 h-5 text-blue-500" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Department</p>
                              <p className="font-semibold text-gray-800 dark:text-white">
                                {studentData.academic.department?.name || 'Not set'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                              <Hash className="w-5 h-5 text-green-500" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Roll Number</p>
                              <p className="font-semibold text-gray-800 dark:text-white">
                                {studentData.academic.rollNumber || 'Not set'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                              <Clock className="w-5 h-5 text-purple-500" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Year / Semester</p>
                              <p className="font-semibold text-gray-800 dark:text-white">
                                {studentData.academic.academicYear 
                                  ? studentData.academic.programType === 'semester'
                                    ? `Y${studentData.academic.academicYear}, S${studentData.academic.semester}`
                                    : `Year ${studentData.academic.academicYear}`
                                  : 'Not set'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                              <Users className="w-5 h-5 text-orange-500" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Enrolled Courses</p>
                              <p className="font-semibold text-gray-800 dark:text-white">
                                {studentData.academic.enrollments?.length || 0}
                              </p>
                            </div>
                          </div>
                        </div>

                        {studentData.academic.enrollments?.length > 0 && (
                          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Enrolled Courses</h4>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                              {studentData.academic.enrollments.slice(0, 6).map((e, i) => (
                                <div key={i} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                                  <p className="font-medium text-sm text-gray-800 dark:text-white">{e.course?.code}</p>
                                  <p className="text-xs text-gray-500 truncate">{e.course?.name}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </Card>

                      <div className="grid lg:grid-cols-2 gap-4">
                        <Card title="Recent Mood Entries" icon={TrendingUp}>
                          {studentData.moods.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {studentData.moods.map((mood, i) => (
                                <div
                                  key={i}
                                  className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-xl flex items-center justify-center"
                                  title={`${new Date(mood.date).toLocaleDateString()} - ${mood.note || 'No note'}`}
                                >
                                  <span className="text-2xl">{getMoodEmoji(mood.mood)}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-gray-500 text-center py-8">No mood entries yet</p>
                          )}
                        </Card>

                        <Card title="Recent Quizzes" icon={FileText}>
                          {studentData.quizzes.length > 0 ? (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {studentData.quizzes.slice(0, 5).map((quiz, i) => (
                                <div key={i} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                                  <div>
                                    <p className="font-medium text-gray-800 dark:text-white">{quiz.quizType}</p>
                                    <p className="text-sm text-gray-500">{new Date(quiz.date).toLocaleDateString()}</p>
                                  </div>
                                  <span className={`px-3 py-1 rounded-full text-sm ${getSeverityColor(quiz.severity)}`}>
                                    {quiz.severity || 'N/A'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-gray-500 text-center py-8">No quizzes taken yet</p>
                          )}
                        </Card>
                      </div>

                      <Card title="Recent Journal Entries" icon={BookOpen}>
                        {studentData.journals.length > 0 ? (
                          <div className="space-y-3 max-h-48 overflow-y-auto">
                            {studentData.journals.slice(0, 3).map((journal, i) => (
                              <div key={i} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                                <p className="text-gray-800 dark:text-white line-clamp-2">{journal.content?.substring(0, 150)}...</p>
                                <p className="text-sm text-gray-500 mt-1">
                                  {new Date(journal.date).toLocaleDateString()}
                                  {journal.sentimentScore && ` • Sentiment: ${(journal.sentimentScore * 100).toFixed(0)}% positive`}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-500 text-center py-8">No journal entries yet</p>
                        )}
                      </Card>
                    </>
                  ) : (
                    <Card className="flex items-center justify-center h-64">
                      <div className="w-12 h-12 border-4 border-primary-light/20 border-t-primary-light rounded-full animate-spin" />
                    </Card>
                  )
                ) : (
                  <Card className="flex flex-col items-center justify-center h-96">
                    <GraduationCap className="w-20 h-20 text-gray-300 mb-4" />
                    <p className="text-gray-500 text-lg">Select a student to view their history</p>
                    <p className="text-gray-400 text-sm mt-1">View academic and mental health data</p>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}