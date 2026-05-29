import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import Navbar from "../components/common/Navbar";
import Sidebar from "../components/common/Sidebar";
import Card from "../components/common/Card";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import { appointmentAPI, availabilityAPI } from "../services/api";
import { useToast } from "../context/ToastContext";
import { Calendar, Clock, User, CheckCircle, XCircle, Star, Award, Info, ChevronRight, MessageSquare } from "lucide-react";

export default function AppointmentsPage() {
  const { user, isCounsellor } = useApp();
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  const [showBooking, setShowBooking] = useState(false);
  const [selectedCounsellor, setSelectedCounsellor] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [showProfile, setShowProfile] = useState(false);
  const [profileCounsellor, setProfileCounsellor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingApt, setRatingApt] = useState(null);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState("");
  const [profileAvailability, setProfileAvailability] = useState(null);
  const [fetchingAvailability, setFetchingAvailability] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [fetchingReviews, setFetchingReviews] = useState(false);

  useEffect(() => {
    fetchData();
  }, [user]);

  useEffect(() => {
    const fetchSlots = async () => {
      if (!selectedCounsellor || !selectedDate) {
        setAvailableSlots([]);
        return;
      }
      setSlotsLoading(true);
      try {
        const { data } = await appointmentAPI.getAvailability(selectedCounsellor._id, selectedDate);
        const booked = data.bookedSlots || [];
        const allSlots = ["9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"];
        setAvailableSlots(allSlots.filter(slot => !booked.includes(slot)));
      } catch (error) {
        console.error("Error fetching slots:", error);
        setAvailableSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    };
    fetchSlots();
  }, [selectedCounsellor, selectedDate]);

  const fetchData = async () => {
    try {
      if (isCounsellor && user?._id) {
        const { data } = await appointmentAPI.getByCounsellor(user._id);
        setAppointments(data);
      } else if (user?._id) {
        const [aptRes, counsRes] = await Promise.all([
          appointmentAPI.getByStudent(user._id),
          appointmentAPI.getCounsellors(),
        ]);
        
        const mockExperts = [
          {
            _id: "mock1",
            name: "Dr. Sarah Jenkins",
            specialization: "Clinical Psychologist",
            bio: "Specializing in anxiety and depression with over 10 years of experience in cognitive behavioral therapy.",
            rating: 4.9,
            experience: "10+ Years",
            totalSessions: "500+",
            avatar: "https://i.pravatar.cc/150?u=sarah",
            availabilityStatus: "available"
          },
          {
            _id: "mock2",
            name: "Michael Chen",
            specialization: "Mindfulness Coach",
            bio: "Expert in mindfulness-based stress reduction and meditation techniques for students.",
            rating: 4.7,
            experience: "7 Years",
            totalSessions: "300+",
            avatar: "https://i.pravatar.cc/150?u=michael",
            availabilityStatus: "busy"
          },
          {
            _id: "mock3",
            name: "Priya Sharma",
            specialization: "Relationship Expert",
            bio: "Helping students navigate social and personal relationships with empathy and professional guidance.",
            rating: 4.8,
            experience: "6 Years",
            totalSessions: "250+",
            avatar: "https://i.pravatar.cc/150?u=priya",
            availabilityStatus: "available"
          }
        ];

        setAppointments(aptRes.data);
        setCounsellors([...counsRes.data, ...mockExperts]);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBook = async () => {
    if (!selectedCounsellor || !selectedDate || !selectedTime) return;
    setSubmitting(true);
    try {
      await appointmentAPI.create({
        studentId: user._id,
        counsellorId: selectedCounsellor._id,
        date: selectedDate,
        timeSlot: selectedTime,
      });
      setShowBooking(false);
      setSelectedCounsellor(null);
      setSelectedDate("");
      setSelectedTime("");
      fetchData();
      toast.success("Appointment booked successfully!");
    } catch (error) {
      console.error("Booking error:", error);
      toast.error(error.response?.data?.error || "Failed to book appointment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await appointmentAPI.update(id, { status });
      fetchData();
      toast.success(`Appointment ${status}`);
    } catch (error) {
      console.error("Update error:", error);
      toast.error("Failed to update appointment");
    }
  };

  const timeSlots = [
    "9:00 AM",
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "2:00 PM",
    "3:00 PM",
    "4:00 PM",
    "5:00 PM",
  ];

  const fetchProfileAvailability = async (counsellorId) => {
    setFetchingAvailability(true);
    setFetchingReviews(true);
    try {
      const [availRes, apptRes] = await Promise.all([
        availabilityAPI.get(counsellorId),
        appointmentAPI.getByCounsellor(counsellorId)
      ]);
      setProfileAvailability(availRes.data);
      // Filter appointments that have ratings and reviews
      const ratedApps = apptRes.data.filter(a => a.rating && a.review);
      setReviews(ratedApps);
    } catch (error) {
      console.error("Error fetching profile details:", error);
      setProfileAvailability(null);
      setReviews([]);
    } finally {
      setFetchingAvailability(false);
      setFetchingReviews(false);
    }
  };

  const handleRateSession = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await appointmentAPI.rate(ratingApt._id, { rating, review });
      toast.success("Thank you for your feedback!");
      setShowRatingModal(false);
      setRating(5);
      setReview("");
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.error || "Error submitting rating");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "confirmed":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "completed":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "cancelled":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "confirmed":
        return <CheckCircle className="w-4 h-4" />;
      case "cancelled":
        return <XCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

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
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">
                  Appointments
                </h1>
                <p className="text-gray-500 dark:text-gray-400">
                  {isCounsellor
                    ? "Manage your counselling sessions"
                    : "Connect with our certified experts and counsellors"}
                </p>
              </div>
              {!isCounsellor && (
                <div className="mt-4 md:mt-0">
                  <Button 
                    onClick={() => {
                      setSelectedCounsellor(null);
                      setShowBooking(true);
                    }} 
                    icon={Calendar}
                  >
                    Book Appointment
                  </Button>
                </div>
              )}
            </div>

            <div className="grid lg:grid-cols-3 gap-8 items-start">
              {/* Left Column: Experts/Counsellors List (Only for Students) */}
              {!isCounsellor && (
                <div className="lg:col-span-2 space-y-6">
                  <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center">
                    <User className="w-5 h-5 mr-2 text-primary-light dark:text-primary-dark" />
                    Our Experts
                  </h2>
                  <div className="grid md:grid-cols-2 gap-6">
                    {counsellors.map((c) => (
                      <Card key={c._id} className="flex flex-col h-full hover:shadow-xl hover:border-primary-light/30 transition-all duration-300 group">
                        <div className="flex items-start space-x-4 mb-4">
                          <div className="relative">
                            <img
                              src={c.avatar || "https://ui-avatars.com/api/?name=" + c.name}
                              alt={c.name}
                              className="w-16 h-16 rounded-2xl object-cover shadow-sm group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <h3 className="font-bold text-gray-800 dark:text-white text-lg">{c.name}</h3>
                              <div className="flex items-center text-yellow-500 text-sm font-bold bg-yellow-50 dark:bg-yellow-900/20 px-2 py-0.5 rounded-full">
                                <Star className="w-3.5 h-3.5 fill-current mr-1" />
                                {c.rating || 4.5}
                              </div>
                            </div>
                            <p className="text-sm text-primary-light dark:text-primary-dark font-medium mb-1">
                              {c.specialization || "Wellness Counsellor"}
                            </p>
                          </div>
                        </div>

                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-4 flex-grow">
                          {c.bio || "Dedicated professional committed to student wellbeing and mental health support."}
                        </p>

                        <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400 mb-6 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-xl">
                          <span className="flex items-center">
                            <Award className="w-3.5 h-3.5 mr-1.5 text-accent" />
                            {c.experience || "5+ Years"}
                          </span>
                          <span className="flex items-center">
                            <MessageSquare className="w-3.5 h-3.5 mr-1.5 text-primary-light" />
                            {c.totalSessions || "100+"} Sessions
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-auto">
                          <Button
                            variant="secondary"
                            onClick={() => {
                              setProfileCounsellor(c);
                              setShowProfile(true);
                              fetchProfileAvailability(c._id);
                            }}
                            className="w-full text-xs"
                          >
                            View Profile
                          </Button>
                          <Button
                            onClick={() => {
                              setSelectedCounsellor(c);
                              setShowBooking(true);
                            }}
                            className="w-full text-xs"
                            icon={Calendar}
                          >
                            Book
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Right Column (or Full Width for Counsellors): Upcoming Appointments */}
              <div className={`${isCounsellor ? "lg:col-span-3" : "lg:col-span-1"} sticky top-8`}>
                <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center mb-6">
                  <Calendar className="w-5 h-5 mr-2 text-primary-light dark:text-primary-dark" />
                  Your Sessions
                </h2>
                
                {appointments.length > 0 ? (
                  <div className="space-y-4">
                    {appointments.map((apt) => (
                      <Card
                        key={apt._id}
                        className="flex flex-col border-l-4 border-l-primary-light dark:border-l-primary-dark hover:shadow-md transition-shadow"
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-primary-light/10 dark:bg-primary-dark/20 rounded-full flex items-center justify-center">
                              <User className="w-5 h-5 text-primary-light dark:text-primary-dark" />
                            </div>
                            <div>
                              <p className="font-bold text-gray-800 dark:text-white">
                                {isCounsellor ? apt.studentId?.name : apt.counsellorId?.name}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {isCounsellor ? "Student" : apt.counsellorId?.specialization || "Counsellor"}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusColor(apt.status)}`}
                          >
                            {getStatusIcon(apt.status)}
                            <span>{apt.status}</span>
                          </span>
                        </div>

                        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3 mb-4 flex items-center justify-between text-sm">
                          <div className="flex items-center text-gray-700 dark:text-gray-300 font-medium">
                            <Calendar className="w-4 h-4 mr-2 text-primary-light dark:text-primary-dark" />
                            {new Date(apt.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </div>
                          <div className="flex items-center text-gray-700 dark:text-gray-300 font-medium">
                            <Clock className="w-4 h-4 mr-2 text-accent" />
                            {apt.timeSlot}
                          </div>
                        </div>

                        <div className="flex items-center justify-end space-x-2 mt-auto">
                          {apt.status === "confirmed" || apt.status === "completed" ? (
                            <div className="flex items-center space-x-3 w-full">
                              <Link
                                to={`/messages/${apt._id}`}
                                className="flex-1 text-center py-2 bg-primary-light/10 dark:bg-primary-dark/20 text-primary-light dark:text-primary-dark rounded-lg hover:bg-primary-light hover:text-white transition-colors text-sm font-bold flex items-center justify-center"
                              >
                                <MessageSquare className="w-4 h-4 mr-2" />
                                Chat
                              </Link>
                              {!isCounsellor && apt.status === "completed" && (
                                <>
                                  {!apt.rating ? (
                                    <button
                                      onClick={() => {
                                        setRatingApt(apt);
                                        setShowRatingModal(true);
                                      }}
                                      className="flex-1 text-center py-2 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400 rounded-lg hover:bg-yellow-100 dark:hover:bg-yellow-900/40 transition-colors text-sm font-bold flex items-center justify-center"
                                    >
                                      <Star className="w-4 h-4 mr-1" />
                                      Rate
                                    </button>
                                  ) : (
                                    <div className="flex-1 flex justify-center items-center text-yellow-500 text-sm font-bold py-2 bg-yellow-50 dark:bg-yellow-900/10 rounded-lg">
                                      <Star className="w-4 h-4 fill-current mr-1" />
                                      {apt.rating}/5
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          ) : (
                            <div className="w-full text-center py-2 bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 rounded-lg text-sm font-medium flex items-center justify-center cursor-not-allowed">
                              <MessageSquare className="w-4 h-4 mr-2 opacity-50" />
                              Chat Disabled
                            </div>
                          )}
                          
                          {isCounsellor && apt.status === "pending" && (
                            <div className="flex space-x-2 w-full mt-2">
                              <button
                                onClick={() => handleStatusUpdate(apt._id, "confirmed")}
                                className="flex-1 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm font-bold"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => handleStatusUpdate(apt._id, "cancelled")}
                                className="flex-1 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm font-bold"
                              >
                                Decline
                              </button>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="text-center py-10 border-dashed border-2">
                    <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1">
                      No Sessions
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {isCounsellor
                        ? "You don't have any appointments."
                        : "Select an expert to book a session."}
                    </p>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      <Modal
        isOpen={showBooking}
        onClose={() => setShowBooking(false)}
        title="Book Appointment"
        size="md"
      >
        <div className="space-y-6">
          {!selectedCounsellor ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
                Select Counsellor
              </label>
              <div className="grid grid-cols-1 gap-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {counsellors.map((c) => (
                  <div
                    key={c._id}
                    onClick={() => setSelectedCounsellor(c)}
                    className="flex items-center space-x-3 p-3 rounded-xl border-2 border-gray-100 dark:border-gray-800 hover:border-primary-light/50 dark:hover:border-primary-dark/50 cursor-pointer transition-all bg-white dark:bg-gray-800"
                  >
                    <div className="relative">
                      <img
                        src={c.avatar || "https://ui-avatars.com/api/?name=" + c.name}
                        alt={c.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <h4 className="font-bold text-gray-800 dark:text-white text-sm">{c.name}</h4>
                        <div className="flex items-center text-yellow-500 text-xs font-bold">
                          <Star className="w-3 h-3 fill-current mr-1" />
                          {c.rating || 4.5}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{c.specialization || "Wellness Counsellor"}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-primary-light/5 dark:bg-primary-dark/5 p-4 rounded-2xl border border-primary-light/20 dark:border-primary-dark/20 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <img 
                  src={selectedCounsellor.avatar || "https://ui-avatars.com/api/?name=" + selectedCounsellor.name} 
                  alt={selectedCounsellor.name}
                  className="w-12 h-12 rounded-full object-cover shadow-sm" 
                />
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white text-lg">Booking with {selectedCounsellor.name}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">{selectedCounsellor.specialization || "Wellness Counsellor"}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCounsellor(null)}
                className="text-sm font-bold text-primary-light dark:text-primary-dark hover:underline bg-white dark:bg-gray-800 px-3 py-1 rounded-lg border border-gray-200 dark:border-gray-700"
              >
                Change
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Select Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white focus:ring-2 focus:ring-primary-light"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Select Time Slot
            </label>
            {slotsLoading ? (
              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <div className="w-4 h-4 border-2 border-primary-light border-t-transparent rounded-full animate-spin" />
                <span>Fetching available slots...</span>
              </div>
            ) : selectedDate && selectedCounsellor ? (
              availableSlots.length > 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot}
                      onClick={() => setSelectedTime(slot)}
                      className={`p-2 rounded-lg text-sm transition-all font-medium ${
                        selectedTime === slot
                          ? "bg-primary-light dark:bg-primary-dark text-white shadow-md scale-105"
                          : "bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-red-500 italic">No slots available for this date. Please try another.</p>
              )
            ) : (
              <p className="text-sm text-gray-500 italic">Select a counsellor and date first</p>
            )}
          </div>

          <Button
            onClick={handleBook}
            disabled={
              !selectedCounsellor ||
              !selectedDate ||
              !selectedTime ||
              submitting
            }
            className="w-full"
          >
            {submitting ? "Booking..." : "Confirm Booking"}
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={showProfile}
        onClose={() => setShowProfile(false)}
        title="Counsellor Profile"
        size="md"
      >
        {profileCounsellor && (
          <div className="space-y-6">
            <div className="flex items-center space-x-4">
              <img
                src={profileCounsellor.avatar || "https://ui-avatars.com/api/?name=" + profileCounsellor.name}
                alt={profileCounsellor.name}
                className="w-24 h-24 rounded-2xl object-cover shadow-md"
              />
              <div>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{profileCounsellor.name}</h2>
                <p className="text-primary-light dark:text-primary-dark font-medium">
                  {profileCounsellor.specialization || "Wellness Counsellor"}
                </p>
                <div className="flex items-center mt-1 text-yellow-500">
                  <Star className="w-4 h-4 fill-current mr-1" />
                  <span className="font-bold">{profileCounsellor.rating || 4.5}</span>
                  <span className="text-gray-400 text-sm font-normal ml-2">({profileCounsellor.totalSessions || "100+"} sessions)</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center">
                  <Info className="w-4 h-4 mr-2" />
                  About
                </h3>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  {profileCounsellor.bio || "A dedicated professional committed to student wellbeing and mental health."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-xs text-gray-400 mb-1">Experience</p>
                  <p className="font-semibold text-gray-800 dark:text-white flex items-center">
                    <Award className="w-4 h-4 mr-2 text-accent" />
                    {profileCounsellor.experience || "5+ Years"}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="text-xs text-gray-400 mb-1">Language</p>
                  <p className="font-semibold text-gray-800 dark:text-white flex items-center">
                    <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
                    English, Hindi
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center">
                  <Clock className="w-4 h-4 mr-2" />
                  General Availability
                </h3>
                {fetchingAvailability ? (
                  <div className="flex items-center space-x-2 text-xs text-gray-500 py-2">
                    <div className="w-3 h-3 border-2 border-primary-light border-t-transparent rounded-full animate-spin" />
                    <span>Loading schedule...</span>
                  </div>
                ) : profileAvailability ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, idx) => (
                        <span
                          key={day}
                          className={`px-2 py-1 rounded text-[10px] font-bold ${
                            profileAvailability.daysOfWeek.includes(idx)
                              ? "bg-primary-light/10 text-primary-light border border-primary-light/20"
                              : "bg-gray-100 text-gray-400 dark:bg-gray-800"
                          }`}
                        >
                          {day}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {profileAvailability.timeSlots.slice(0, 6).map((slot, i) => (
                        <span key={i} className="text-[11px] px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-lg border border-gray-200 dark:border-gray-700">
                          {slot.start} - {slot.end}
                        </span>
                      ))}
                      {profileAvailability.timeSlots.length > 6 && (
                        <span className="text-[11px] text-gray-400">+{profileAvailability.timeSlots.length - 6} more</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 italic">Schedule information unavailable</p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Reviews & Feedback
                </h3>
                {fetchingReviews ? (
                  <div className="flex items-center space-x-2 text-xs text-gray-500 py-2">
                    <div className="w-3 h-3 border-2 border-primary-light border-t-transparent rounded-full animate-spin" />
                    <span>Loading reviews...</span>
                  </div>
                ) : reviews.length > 0 ? (
                  <div className="space-y-3">
                    {reviews.map((rev, i) => (
                      <div key={i} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs font-bold text-gray-800 dark:text-white">
                            {rev.studentId?.name || "Student"}
                          </p>
                          <div className="flex items-center text-yellow-500">
                            {[...Array(5)].map((_, idx) => (
                              <Star key={idx} className={`w-2.5 h-2.5 ${idx < rev.rating ? "fill-current" : "text-gray-300 dark:text-gray-600"}`} />
                            ))}
                          </div>
                        </div>
                        <p className="text-[11px] text-gray-600 dark:text-gray-300 italic">
                          "{rev.review}"
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 italic">No reviews yet for this counsellor</p>
                )}
              </div>
            </div>

            <Button
              onClick={() => {
                setSelectedCounsellor(profileCounsellor);
                setShowProfile(false);
                setShowBooking(true);
              }}
              className="w-full"
              icon={Calendar}
            >
              Book with {profileCounsellor.name.split(" ")[0]}
            </Button>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showRatingModal}
        onClose={() => setShowRatingModal(false)}
        title="Rate your session"
        size="md"
      >
        <form onSubmit={handleRateSession} className="space-y-6">
          <div className="text-center">
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              How was your experience with {ratingApt?.counsellorId?.name}?
            </p>
            <div className="flex justify-center space-x-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  className={`p-1 transition-all ${rating >= s ? "text-yellow-500 scale-110" : "text-gray-300 dark:text-gray-600"}`}
                >
                  <Star className={`w-8 h-8 ${rating >= s ? "fill-current" : ""}`} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Leave a review (optional)
            </label>
            <textarea
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Tell us about your experience..."
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white focus:ring-2 focus:ring-primary-light h-32 resize-none"
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Review"}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
