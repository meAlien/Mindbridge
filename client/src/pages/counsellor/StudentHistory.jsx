import { useState, useEffect } from 'react';
import Navbar from '../../components/common/Navbar';
import Sidebar from '../../components/common/Sidebar';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { counsellorStudentsAPI, appointmentAPI } from '../../services/api';
import { 
  User, ChevronRight, TrendingUp, FileText, MessageCircle, Calendar, Search,
  GraduationCap, Hash, Building, Clock, BookOpen, Users, AlertTriangle,
  Activity, BookMarked, Heart, ArrowRight
} from 'lucide-react';

export default function CounsellorStudentHistory() {
  const { user } = useApp();
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetail, setStudentDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      fetchStudentDetail(selectedStudent._id);
    }
  }, [selectedStudent]);

  const fetchStudents = async () => {
    try {
      const { data } = await counsellorStudentsAPI.getAll();
      setStudents(data);
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentDetail = async (studentId) => {
    try {
      const { data } = await counsellorStudentsAPI.getById(studentId);
      setStudentDetail(data);
    } catch (error) {
      console.error('Error fetching student detail:', error);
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

  const getRiskBadge = (riskLevel) => {
    if (riskLevel === 'high') return { bg: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300', text: 'High Risk' };
    if (riskLevel === 'medium') return { bg: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300', text: 'Medium Risk' };
    return { bg: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300', text: 'Low Risk' };
  };

  const filteredStudents = students.filter(s =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.email?.toLowerCase().includes(search.toLowerCase()) ||
    s.rollNumber?.toLowerCase().includes(search.toLowerCase())
  );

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
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">Student Overview</h1>
              <p className="text-gray-500 dark:text-gray-400">View student profiles with academic and mental health information</p>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-1 p-0">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search by name, email, or roll no..."
                      className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">{filteredStudents.length} students</p>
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
                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-gray-800 dark:text-white truncate">{student.name}</p>
                            {student.mentalHealth?.avgMood && (
                              <span className="text-lg">{getMoodEmoji(student.mentalHealth.recentMood)}</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 truncate">{student.email}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            {student.rollNumber && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-600 rounded">
                                {student.rollNumber}
                              </span>
                            )}
                            {student.department && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                                {student.department?.code || student.department}
                              </span>
                            )}
                            {student.mentalHealth?.avgMood && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-purple-100 text-purple-600 rounded">
                                Mood: {student.mentalHealth.avgMood}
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
                  studentDetail ? (
                    <>
                      <Card>
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-4">
                            <div className="w-16 h-16 bg-gradient-to-br from-primary-light to-accent rounded-full flex items-center justify-center">
                              {selectedStudent.avatar ? (
                                <img src={selectedStudent.avatar} alt={selectedStudent.name} className="w-full h-full object-cover rounded-full" />
                              ) : (
                                <span className="text-2xl text-white font-bold">
                                  {selectedStudent.name?.charAt(0).toUpperCase()}
                                </span>
                              )}
                            </div>
                            <div>
                              <h2 className="text-xl font-bold text-gray-800 dark:text-white">{studentDetail.profile.name}</h2>
                              <p className="text-gray-500">{studentDetail.profile.email}</p>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                {studentDetail.academic.rollNumber && (
                                  <span className="text-sm flex items-center gap-1 text-blue-600">
                                    <Hash className="w-3 h-3" /> {studentDetail.academic.rollNumber}
                                  </span>
                                )}
                                {studentDetail.academic.section && (
                                  <span className="text-sm text-gray-500">Section {studentDetail.academic.section}</span>
                                )}
                              </div>
                            </div>
                          </div>
                          {studentDetail.mentalHealth.riskLevel && (
                            <div className={`px-3 py-1.5 rounded-full text-sm font-medium ${getRiskBadge(studentDetail.mentalHealth.riskLevel).bg}`}>
                              {getRiskBadge(studentDetail.mentalHealth.riskLevel).text}
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                            <Heart className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                            <p className="text-xl font-bold text-gray-800 dark:text-white">
                              {studentDetail.mentalHealth.avgMood || 'N/A'}
                            </p>
                            <p className="text-xs text-gray-500">Avg Mood</p>
                          </div>
                          <div className="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-xl">
                            <Activity className="w-5 h-5 text-orange-500 mx-auto mb-1" />
                            <p className="text-xl font-bold text-gray-800 dark:text-white">
                              {studentDetail.mentalHealth.currentStreak || 0}
                            </p>
                            <p className="text-xs text-gray-500">Day Streak</p>
                          </div>
                          <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
                            <MessageCircle className="w-5 h-5 text-purple-500 mx-auto mb-1" />
                            <p className="text-xl font-bold text-gray-800 dark:text-white">
                              {studentDetail.mentalHealth.quizzes.length}
                            </p>
                            <p className="text-xs text-gray-500">Quizzes Taken</p>
                          </div>
                          <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
                            <Calendar className="w-5 h-5 text-green-500 mx-auto mb-1" />
                            <p className="text-xl font-bold text-gray-800 dark:text-white">
                              {studentDetail.mentalHealth.appointments.length}
                            </p>
                            <p className="text-xs text-gray-500">Sessions</p>
                          </div>
                        </div>
                      </Card>

                      <Card title="Academic Details" icon={GraduationCap}>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                              <Building className="w-5 h-5 text-blue-500" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Department</p>
                              <p className="font-semibold text-gray-800 dark:text-white">
                                {studentDetail.academic.department?.name || 'Not set'}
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
                                {studentDetail.academic.rollNumber || 'Not set'}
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
                                {studentDetail.academic.academicYear 
                                  ? studentDetail.academic.programType === 'semester'
                                    ? `Y${studentDetail.academic.academicYear}, S${studentDetail.academic.semester}`
                                    : `Year ${studentDetail.academic.academicYear}`
                                  : 'Not set'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                              <BookMarked className="w-5 h-5 text-orange-500" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Enrolled Courses</p>
                              <p className="font-semibold text-gray-800 dark:text-white">
                                {studentDetail.enrollments.length}
                              </p>
                            </div>
                          </div>
                        </div>

                        {studentDetail.enrollments.length > 0 && (
                          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Enrolled Courses</h4>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                              {studentDetail.enrollments.slice(0, 6).map((e, i) => (
                                <div key={i} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                                  <p className="font-medium text-sm text-gray-800 dark:text-white">{e.course?.code}</p>
                                  <p className="text-xs text-gray-500 truncate">{e.course?.name}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </Card>

                      <Card title="Mood History" icon={TrendingUp}>
                        {studentDetail.mentalHealth.recentMoodHistory.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {studentDetail.mentalHealth.recentMoodHistory.map((m, i) => (
                              <div
                                key={i}
                                className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-xl flex items-center justify-center"
                                title={new Date(m.date).toLocaleDateString()}
                              >
                                <span className="text-2xl">{getMoodEmoji(m.mood)}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-500 text-center py-8">No mood entries recorded</p>
                        )}
                      </Card>

                      <div className="grid lg:grid-cols-2 gap-4">
                        <Card title="Recent Quizzes" icon={FileText}>
                          {studentDetail.mentalHealth.quizzes.length > 0 ? (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {studentDetail.mentalHealth.quizzes.slice(0, 5).map((quiz, i) => (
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
                            <p className="text-gray-500 text-center py-8">No quizzes taken</p>
                          )}
                        </Card>

                        <Card title="Recent Journals" icon={BookOpen}>
                          {studentDetail.mentalHealth.journals.length > 0 ? (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {studentDetail.mentalHealth.journals.slice(0, 3).map((j, i) => (
                                <div key={i} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                                  <p className="text-sm text-gray-800 dark:text-white line-clamp-2">{j.content}...</p>
                                  <p className="text-xs text-gray-500 mt-1">
                                    {new Date(j.date).toLocaleDateString()} • {j.sentiment}
                                  </p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-gray-500 text-center py-8">No journal entries</p>
                          )}
                        </Card>
                      </div>

                      <Card title="Session History" icon={Calendar}>
                        {studentDetail.mentalHealth.appointments.length > 0 ? (
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                            {studentDetail.mentalHealth.appointments.map((apt, i) => (
                              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                                <div>
                                  <p className="font-medium text-gray-800 dark:text-white">
                                    {apt.counsellor?.name || 'Session'}
                                  </p>
                                  <p className="text-sm text-gray-500">
                                    {new Date(apt.date).toLocaleDateString()} at {apt.timeSlot}
                                  </p>
                                </div>
                                <span className={`px-2 py-1 rounded-full text-xs ${
                                  apt.status === 'completed' ? 'bg-green-100 text-green-800' :
                                  apt.status === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                                  'bg-yellow-100 text-yellow-800'
                                }`}>
                                  {apt.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-500 text-center py-8">No session history</p>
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
                    <Users className="w-20 h-20 text-gray-300 mb-4" />
                    <p className="text-gray-500 text-lg">Select a student to view their details</p>
                    <p className="text-gray-400 text-sm mt-1">See academic and mental health information</p>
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