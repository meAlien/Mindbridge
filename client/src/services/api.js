import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export const userAPI = {
  getAll: () => api.get("/users"),
  register: (data) => api.post("/users/register", data),
  login: (data) => api.post("/users/login", data),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
};

export const moodAPI = {
  getAll: (userId) => api.get(`/mood/${userId}`),
  create: (data) => api.post("/mood", data),
  getStreak: (userId) => api.get(`/mood/streak/${userId}`),
};

export const quizAPI = {
  getAll: (userId) => api.get(`/quiz/${userId}`),
  submit: (data) => api.post("/quiz/submit", data),
};

export const journalAPI = {
  getAll: (userId) => api.get(`/journal/${userId}`),
  create: (data) => api.post("/journal", data),
  delete: (id) => api.delete(`/journal/${id}`),
};

export const appointmentAPI = {
  getAll: () => api.get("/appointments"),
  getByStudent: (studentId) => api.get(`/appointments/student/${studentId}`),
  getByCounsellor: (counsellorId) =>
    api.get(`/appointments/counsellor/${counsellorId}`),
  getCounsellors: () => api.get("/appointments/counsellors"),
  getAvailability: (counsellorId, date) =>
    api.get(`/appointments/availability/${counsellorId}/${date}`),
  create: (data) => api.post("/appointments", data),
  update: (id, data) => api.put(`/appointments/${id}`, data),
  rate: (id, data) => api.post(`/appointments/${id}/rate`, data),
};

export const forumAPI = {
  getPosts: (params) => api.get("/forum/posts", { params }),
  createPost: (data) => api.post("/forum/posts", data),
  reply: (postId, data) => api.post(`/forum/reply/${postId}`, data),
  upvote: (postId) => api.put(`/forum/upvote/${postId}`),
  reportPost: (postId, data) => api.post(`/forum/report/${postId}`, data),
};

export const resourceAPI = {
  getAll: (params) => api.get("/resources", { params }),
  getById: (id) => api.get(`/resources/${id}`),
};

export const aiAPI = {
  chat: (message, history, liveContext) =>
    api.post("/ai/chat", { message, conversationHistory: history, liveContext }),
};

export const contextAPI = {
  getLive: (userId, activeModule, timeOnPage) => {
    const params = {};
    if (activeModule) params.activeModule = activeModule;
    if (timeOnPage) params.timeOnPage = timeOnPage;
    return api.get(`/context/live/${userId}`, { params });
  },
};

export const adminAPI = {
  getStats: (params) => api.get("/admin/stats", params),
};


export const adminUsersAPI = {
  getAll: () => api.get("/admin/users"),
  create: (data) => api.post("/admin/users", data),
  updateRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  deactivate: (id) => api.put(`/admin/users/${id}/deactivate`),
  activate: (id) => api.put(`/admin/users/${id}/activate`),
};

export const adminResourcesAPI = {
  getAll: () => api.get("/admin/resources"),
  create: (data) => api.post("/admin/resources", data),
  update: (id, data) => api.put(`/admin/resources/${id}`, data),
  delete: (id) => api.delete(`/admin/resources/${id}`),
};

export const adminModerationAPI = {
  getPosts: (params) => api.get("/admin/moderation/posts", { params }),
  deletePost: (id, data) =>
    api.delete(`/admin/moderation/posts/${id}`, { data }),
  pinPost: (id, data) => api.put(`/admin/moderation/posts/${id}/pin`, data),
  unpinPost: (id, data) => api.put(`/admin/moderation/posts/${id}/unpin`, data),
  markSafe: (id, data) =>
    api.put(`/admin/moderation/posts/${id}/mark-safe`, data),
  getLogs: () => api.get("/admin/moderation/logs"),
};

export const adminAlertsAPI = {
  getAtRisk: () => api.get("/admin/alerts/at-risk"),
};

export const adminCounsellorsAPI = {
  getAll: () => api.get("/admin/counsellors"),
};

export const announcementsAPI = {
  getAll: () => api.get("/announcements"),
  create: (data) => api.post("/announcements", data),
  delete: (id) => api.delete(`/announcements/${id}`),
};

export const notificationAPI = {
  getAll: (userId, params = {}) =>
    api.get(`/notifications/${userId}`, { params }),
  getUnreadCount: (userId) => api.get(`/notifications/${userId}/unread-count`),
  markAsRead: (notificationId) =>
    api.put(`/notifications/${notificationId}/read`),
  markAllAsRead: (userId) => api.put(`/notifications/${userId}/read-all`),
  create: (data) => api.post("/notifications", data),
  delete: (notificationId) => api.delete(`/notifications/${notificationId}`),
  clearRead: (userId) => api.delete(`/notifications/${userId}/clear-read`),
};


export const availabilityAPI = {
  get: (counsellorId) => api.get(`/availability/${counsellorId}`),
  update: (counsellorId, data) =>
    api.put(`/availability/${counsellorId}`, data),
  getAvailableSlots: (counsellorId, date) =>
    api.get(`/availability/${counsellorId}/available-slots/${date}`),
};

export const messageAPI = {
  getConversation: (appointmentId) =>
    api.get(`/messages/conversation/${appointmentId}`),
  getConversations: (userId) => api.get(`/messages/conversations/${userId}`),
  getUnread: (userId, role) =>
    api.get(`/messages/user/${userId}`, { params: { role } }),
  send: (data) => api.post("/messages", data),
  markRead: (messageId) => api.put(`/messages/${messageId}/read`),
  markConversationRead: (appointmentId, userId) =>
    api.put(`/messages/conversation/${appointmentId}/read/${userId}`),
};

export const chatHistoryAPI = {
  get: (userId, limit = 50) =>
    api.get(`/chat-history/${userId}`, { params: { limit } }),
  add: (userId, role, content) =>
    api.post(`/chat-history/${userId}`, { role, content }),
  clear: (userId) => api.delete(`/chat-history/${userId}`),
};

export const adminAcademicAPI = {
  getDepartments: () => api.get("/admin/academic/departments"),
  createDepartment: (data) => api.post("/admin/academic/departments", data),
  updateDepartment: (id, data) => api.put(`/admin/academic/departments/${id}`, data),
  deleteDepartment: (id) => api.delete(`/admin/academic/departments/${id}`),

  getCourses: () => api.get("/admin/academic/courses"),
  getCoursesByDepartment: (deptId) => api.get(`/admin/academic/courses/by-department/${deptId}`),
  createCourse: (data) => api.post("/admin/academic/courses", data),
  updateCourse: (id, data) => api.put(`/admin/academic/courses/${id}`, data),
  deleteCourse: (id) => api.delete(`/admin/academic/courses/${id}`),

  getSections: () => api.get("/admin/academic/sections"),
  getCourseSections: (courseId) => api.get(`/admin/academic/courses/${courseId}/sections`),
  createSection: (data) => api.post("/admin/academic/sections", data),
  updateSection: (id, data) => api.put(`/admin/academic/sections/${id}`, data),
  deleteSection: (id) => api.delete(`/admin/academic/sections/${id}`),

  getEnrollments: () => api.get("/admin/academic/enrollments"),
  getStudentEnrollments: (studentId) => api.get(`/admin/academic/enrollments/students/${studentId}`),
  createEnrollment: (data) => api.post("/admin/academic/enrollments", data),
  bulkEnroll: (data) => api.post("/admin/academic/enrollments/bulk", data),
  updateEnrollment: (id, data) => api.put(`/admin/academic/enrollments/${id}`, data),

  getStats: () => api.get("/admin/academic/stats"),
  getStudents: () => api.get("/admin/academic/students"),
};

export const studentAcademicAPI = {
  getProfile: (userId) => api.get("/students/profile", { params: { userId } }),
  updateProfile: (userId, data) => api.put("/students/profile", data, { params: { userId } }),
  getCourses: (userId) => api.get("/students/courses", { params: { userId } }),
  getSchedule: (userId) => api.get("/students/schedule", { params: { userId } }),
};

export const counsellorStudentsAPI = {
  getAll: () => api.get("/counsellor/students"),
  getById: (id) => api.get(`/counsellor/students/${id}`),
};

export default api;
