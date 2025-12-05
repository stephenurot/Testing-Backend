import React, { useState, useEffect } from "react";
import {
  sendSMS,
  sendEmail,
  testSMSAPI,
  checkBackendHealth,
} from "./services/smsApi";
import {
  Send,
  Calendar,
  Users,
  Edit2,
  Trash2,
  Plus,
  X,
  Check,
  Clock,
  AlertCircle,
  Mail,
  MessageSquare,
  Settings,
  Menu,
  ChevronRight,
} from "lucide-react";

const NotificationSystem = () => {
  const [activePanel, setActivePanel] = useState("compose");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [messageType, setMessageType] = useState("sms");
  const [messageMode, setMessageMode] = useState("custom");
  const [customMessage, setCustomMessage] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("pms_reminder");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [showScheduleFields, setShowScheduleFields] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [editingScheduled, setEditingScheduled] = useState(null);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showCustomerSelection, setShowCustomerSelection] = useState(false);
  const [error, setError] = useState(null);
  const [showError, setShowError] = useState(false);
  const [backendStatus, setBackendStatus] = useState("checking");

  const [scheduledMessages, setScheduledMessages] = useState([
    {
      id: 1,
      customer: "St. Mary's Hospital",
      type: "email",
      subject: "PMS Reminder - GE Voluson E10",
      message: "Your GE Voluson E10 is due for PMS on Dec 15, 2024",
      scheduledFor: "2024-12-10T09:00",
      equipment: "GE Voluson E10",
    },
    {
      id: 2,
      customer: "City Medical Center",
      type: "sms",
      message: "Reminder: Philips EPIQ 7 maintenance scheduled",
      scheduledFor: "2024-12-12T14:30",
      equipment: "Philips EPIQ 7",
    },
  ]);

  const [customers, setCustomers] = useState([
    {
      id: 1,
      name: "St. Mary's Hospital",
      email: "astastaria1975@gmail.com",
      phone: "639999275210", // Updated format
      equipment: [
        {
          id: 1,
          model: "GE Voluson E10",
          serialNumber: "GE-VE10-2023-001",
          lastPMS: "2024-06-15",
          nextPMS: "2024-12-15",
          warrantyExpiry: "2025-06-15",
          status: "Maintenance Due",
        },
        {
          id: 2,
          model: "Samsung HS70A",
          serialNumber: "SAM-HS70-2023-002",
          lastPMS: "2024-09-01",
          nextPMS: "2025-03-01",
          warrantyExpiry: "2026-01-01",
          status: "Active",
        },
      ],
    },
    {
      id: 2,
      name: "City Medical Center",
      email: "astastaria1975@gmail.com",
      phone: "639999275210", // Updated format
      equipment: [
        {
          id: 3,
          model: "Philips EPIQ 7",
          serialNumber: "PHI-EP7-2022-003",
          lastPMS: "2024-10-20",
          nextPMS: "2025-04-20",
          warrantyExpiry: "2024-10-20",
          status: "Active",
        },
      ],
    },
    {
      id: 3,
      name: "General Hospital",
      email: "astastaria1975@gmail.com",
      phone: "639999275210", // Updated format
      equipment: [
        {
          id: 4,
          model: "Mindray DC-80",
          serialNumber: "MIN-DC80-2023-004",
          lastPMS: "2024-05-10",
          nextPMS: "2024-11-10",
          warrantyExpiry: "2025-12-01",
          status: "Maintenance Due",
        },
      ],
    },
  ]);

  const templates = {
    pms_reminder:
      "Dear {customer}, this is a reminder that your {equipment} (S/N: {serial}) is due for Preventive Maintenance Service on {date}. Please contact us to schedule.",
    warranty_expiry:
      "Dear {customer}, the warranty for your {equipment} (S/N: {serial}) will expire on {date}. Contact us for extended coverage options.",
    maintenance_complete:
      "Dear {customer}, the scheduled maintenance for your {equipment} (S/N: {serial}) has been completed successfully.",
    urgent_service:
      "URGENT: Dear {customer}, your {equipment} (S/N: {serial}) requires immediate attention. Please contact our service team.",
  };

  // Check backend status on component mount
  useEffect(() => {
    const checkStatus = async () => {
      try {
        await checkBackendHealth();
        setBackendStatus("connected");
      } catch (error) {
        setBackendStatus("disconnected");
        console.error("Backend check failed:", error);
      }
    };

    checkStatus();
  }, []);

  const getEquipmentStatus = (equipment) => {
    const today = new Date();
    const nextPMS = new Date(equipment.nextPMS);
    return nextPMS <= today ? "Maintenance Due" : "Active";
  };

  const updateEquipmentStatus = () => {
    setCustomers((prevCustomers) =>
      prevCustomers.map((customer) => ({
        ...customer,
        equipment: customer.equipment.map((eq) => ({
          ...eq,
          status: getEquipmentStatus(eq),
        })),
      }))
    );
  };

  useEffect(() => {
    updateEquipmentStatus();
  }, []);

  const getPreviewMessage = () => {
    if (messageMode === "custom") {
      return customMessage;
    }

    return templates[selectedTemplate]
      .replace(/{customer}/g, selectedCustomer?.name || "{customer}")
      .replace(/{equipment}/g, selectedEquipment?.model || "{equipment}")
      .replace(/{serial}/g, selectedEquipment?.serialNumber || "{serial}")
      .replace(
        /{date}/g,
        selectedEquipment
          ? new Date(selectedEquipment.nextPMS).toLocaleDateString()
          : "{date}"
      );
  };

  const handleSendMessage = async () => {
    if (!selectedCustomer || !selectedEquipment) {
      alert("Please select a customer and equipment first");
      return;
    }

    // Check backend connection
    if (backendStatus === "disconnected") {
      setError(
        "Backend server is not connected. Please make sure the server is running on port 5000."
      );
      setShowError(true);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let messageContent = "";

      if (messageMode === "custom") {
        messageContent = customMessage;
      } else {
        // Replace template variables
        messageContent = templates[selectedTemplate]
          .replace(/{customer}/g, selectedCustomer.name)
          .replace(/{equipment}/g, selectedEquipment.model)
          .replace(/{serial}/g, selectedEquipment.serialNumber)
          .replace(
            /{date}/g,
            new Date(selectedEquipment.nextPMS).toLocaleDateString()
          );
      }

      console.log("Attempting to send:", {
        type: messageType,
        to:
          messageType === "sms"
            ? selectedCustomer.phone
            : selectedCustomer.email,
        message: messageContent,
      });

      // Send SMS or Email based on messageType
      if (messageType === "sms") {
        await sendSMS(selectedCustomer.phone, messageContent);
      } else {
        // Replace the email simulation with this:
        await sendEmail(
          selectedCustomer.email,
          emailSubject || "BioMed Notify - Maintenance Update", // Default subject if empty
          messageContent,
          selectedCustomer.name,
          selectedEquipment.model
        );
      }

      setLoading(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);

      // Handle scheduling if enabled
      if (showScheduleFields && scheduledDate && scheduledTime) {
        const newScheduled = {
          id: Date.now(),
          customer: selectedCustomer.name,
          type: messageType,
          subject: messageType === "email" ? emailSubject : undefined,
          message: messageContent,
          scheduledFor: `${scheduledDate}T${scheduledTime}`,
          equipment: selectedEquipment.model,
        };
        setScheduledMessages([...scheduledMessages, newScheduled]);
      }

      // Reset form
      setCustomMessage("");
      setEmailSubject("");
      setScheduledDate("");
      setScheduledTime("");
      setShowScheduleFields(false);
      setShowCustomerSelection(false);
      setSelectedCustomer(null);
      setSelectedEquipment(null);
    } catch (err) {
      setLoading(false);
      console.error("Message sending error details:", err);
      setError(err.message);
      setShowError(true);
      setTimeout(() => setShowError(false), 5000);
    }
  };

  const deleteScheduledMessage = (id) => {
    setScheduledMessages(scheduledMessages.filter((msg) => msg.id !== id));
  };

  const handleEquipmentUpdate = (customerId, equipmentId, updates) => {
    setCustomers((prevCustomers) =>
      prevCustomers.map((customer) =>
        customer.id === customerId
          ? {
              ...customer,
              equipment: customer.equipment.map((eq) =>
                eq.id === equipmentId
                  ? {
                      ...eq,
                      ...updates,
                      status: getEquipmentStatus({ ...eq, ...updates }),
                    }
                  : eq
              ),
            }
          : customer
      )
    );
    setShowEquipmentModal(false);
    setEditingEquipment(null);
  };

  const handleCustomerSelect = (customer) => {
    setSelectedCustomer(customer);
    setSelectedEquipment(null);
  };

  const handleEquipmentSelect = (equipment) => {
    setSelectedEquipment(equipment);
    setShowCustomerSelection(false);
  };

  const LoadingAnimation = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-8 flex flex-col items-center space-y-4 shadow-2xl animate-fadeIn">
        <div className="relative w-20 h-20">
          <div className="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <p className="text-gray-700 font-medium">Sending message...</p>
      </div>
    </div>
  );

  const SuccessAnimation = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-8 flex flex-col items-center space-y-4 shadow-2xl animate-fadeIn">
        <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center animate-scaleIn">
          <Check className="w-12 h-12 text-white" />
        </div>
        <p className="text-gray-700 font-medium">Message sent successfully!</p>
      </div>
    </div>
  );

  const ErrorAnimation = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-8 flex flex-col items-center space-y-4 shadow-2xl animate-fadeIn">
        <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center animate-scaleIn">
          <AlertCircle className="w-12 h-12 text-white" />
        </div>
        <p className="text-gray-700 font-medium text-center">{error}</p>
        <button
          onClick={() => setShowError(false)}
          className="px-6 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
        >
          Try Again
        </button>
      </div>
    </div>
  );

  const EquipmentModal = () => {
    const [formData, setFormData] = useState(
      editingEquipment || {
        model: "",
        serialNumber: "",
        lastPMS: "",
        nextPMS: "",
        warrantyExpiry: "",
      }
    );

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fadeIn">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-800">Edit Equipment</h3>
            <button
              onClick={() => {
                setShowEquipmentModal(false);
                setEditingEquipment(null);
              }}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Model
              </label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) =>
                  setFormData({ ...formData, model: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Serial Number
              </label>
              <input
                type="text"
                value={formData.serialNumber}
                onChange={(e) =>
                  setFormData({ ...formData, serialNumber: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last PMS Date
              </label>
              <input
                type="date"
                value={formData.lastPMS}
                onChange={(e) =>
                  setFormData({ ...formData, lastPMS: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Next PMS Due
              </label>
              <input
                type="date"
                value={formData.nextPMS}
                onChange={(e) =>
                  setFormData({ ...formData, nextPMS: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Warranty Expiry
              </label>
              <input
                type="date"
                value={formData.warrantyExpiry}
                onChange={(e) =>
                  setFormData({ ...formData, warrantyExpiry: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={() =>
                handleEquipmentUpdate(
                  editingEquipment.customerId,
                  editingEquipment.id,
                  formData
                )
              }
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-lg font-medium hover:from-blue-700 hover:to-blue-800 transition-all duration-300 shadow-lg hover:shadow-xl"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    );
  };

  const CustomerSelectionModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-6 w-full max-w-4xl max-h-[80vh] overflow-auto shadow-2xl animate-fadeIn">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-gray-800">
            Select Customer & Equipment
          </h3>
          <button
            onClick={() => setShowCustomerSelection(false)}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-4">
          {customers.map((customer) => (
            <div
              key={customer.id}
              className="border border-gray-200 rounded-xl overflow-hidden"
            >
              <div
                className={`p-4 cursor-pointer transition-all duration-300 ${
                  selectedCustomer?.id === customer.id
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
                onClick={() => handleCustomerSelect(customer)}
              >
                <h4 className="font-bold text-lg">{customer.name}</h4>
                <div className="flex items-center space-x-4 text-sm mt-1">
                  <span className="flex items-center space-x-1">
                    <Mail className="w-4 h-4" />
                    <span>{customer.email}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <MessageSquare className="w-4 h-4" />
                    <span>{customer.phone}</span>
                  </span>
                </div>
              </div>

              {selectedCustomer?.id === customer.id && (
                <div className="p-4 bg-white animate-fadeIn">
                  <p className="text-sm font-medium text-gray-700 mb-3">
                    Select Equipment:
                  </p>
                  <div className="grid grid-cols-1 gap-3">
                    {customer.equipment.map((eq) => (
                      <div
                        key={eq.id}
                        onClick={() => handleEquipmentSelect(eq)}
                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-300 ${
                          selectedEquipment?.id === eq.id
                            ? "border-blue-600 bg-blue-50"
                            : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h5 className="font-bold text-gray-800">
                              {eq.model}
                            </h5>
                            <p className="text-sm text-gray-500">
                              S/N: {eq.serialNumber}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              Next PMS:{" "}
                              {new Date(eq.nextPMS).toLocaleDateString()}
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              eq.status === "Active"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {eq.status}
                          </span>
                        </div>
                        {selectedEquipment?.id === eq.id && (
                          <div className="mt-3 pt-3 border-t border-gray-200">
                            <Check className="w-5 h-5 text-blue-600" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {selectedCustomer && selectedEquipment && (
          <button
            onClick={() => setShowCustomerSelection(false)}
            className="w-full mt-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 transition-all duration-300 shadow-lg hover:shadow-xl"
          >
            Continue with {selectedEquipment.model}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scaleIn {
          from { transform: scale(0); }
          to { transform: scale(1); }
        }
        @keyframes slideIn {
          from { transform: translateX(-100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-fadeIn { animation: fadeIn 0.3s ease-out; }
        .animate-scaleIn { animation: scaleIn 0.4s ease-out; }
        .animate-slideIn { animation: slideIn 0.3s ease-out; }
      `}</style>

      {/* Backend Status Indicator */}
      <div
        className={`fixed top-4 right-4 z-40 px-4 py-2 rounded-lg text-white font-medium ${
          backendStatus === "connected"
            ? "bg-green-500"
            : backendStatus === "disconnected"
            ? "bg-red-500"
            : "bg-yellow-500"
        }`}
      >
        Backend:{" "}
        {backendStatus === "connected"
          ? "Connected"
          : backendStatus === "disconnected"
          ? "Disconnected"
          : "Checking..."}
      </div>

      {/* Test Button */}
      <div className="fixed top-16 right-4 z-40">
        <button
          onClick={testSMSAPI}
          className="px-4 py-2 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-colors shadow-lg"
        >
          Test SMS API
        </button>
      </div>

      {loading && <LoadingAnimation />}
      {showSuccess && <SuccessAnimation />}
      {showError && <ErrorAnimation />}
      {showEquipmentModal && <EquipmentModal />}
      {showCustomerSelection && <CustomerSelectionModal />}

      <div className="flex h-screen">
        {/* Left Sidebar */}
        <div
          className={`bg-white shadow-2xl border-r border-gray-200 transition-all duration-300 ${
            sidebarCollapsed ? "w-16" : "w-64"
          }`}
        >
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            {!sidebarCollapsed && (
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  BioMed Notify
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  Equipment Management
                </p>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5 text-gray-600" />
            </button>
          </div>

          <nav className="p-4 space-y-2">
            <button
              onClick={() => setActivePanel("compose")}
              className={`w-full flex items-center ${
                sidebarCollapsed ? "justify-center" : "space-x-3"
              } px-4 py-3 rounded-xl transition-all duration-300 ${
                activePanel === "compose"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
              title="Compose"
            >
              <Edit2 className="w-5 h-5" />
              {!sidebarCollapsed && (
                <span className="font-medium">Compose</span>
              )}
            </button>

            <button
              onClick={() => setActivePanel("scheduled")}
              className={`w-full flex items-center ${
                sidebarCollapsed ? "justify-center" : "space-x-3"
              } px-4 py-3 rounded-xl transition-all duration-300 ${
                activePanel === "scheduled"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
              title="Scheduled"
            >
              <Calendar className="w-5 h-5" />
              {!sidebarCollapsed && (
                <>
                  <span className="font-medium">Scheduled</span>
                  <span
                    className={`ml-auto px-2 py-1 rounded-full text-xs font-bold ${
                      activePanel === "scheduled"
                        ? "bg-white text-blue-600"
                        : "bg-blue-100 text-blue-600"
                    }`}
                  >
                    {scheduledMessages.length}
                  </span>
                </>
              )}
            </button>

            <button
              onClick={() => setActivePanel("customers")}
              className={`w-full flex items-center ${
                sidebarCollapsed ? "justify-center" : "space-x-3"
              } px-4 py-3 rounded-xl transition-all duration-300 ${
                activePanel === "customers"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
              title="Customers"
            >
              <Users className="w-5 h-5" />
              {!sidebarCollapsed && (
                <span className="font-medium">Customers</span>
              )}
            </button>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          {activePanel === "compose" && (
            <div className="p-8 animate-fadeIn">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">
                Compose Message
              </h2>

              <div className="bg-white rounded-2xl shadow-xl p-6 space-y-6">
                {/* Message Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Message Type
                  </label>
                  <div className="flex space-x-4">
                    <button
                      onClick={() => {
                        setMessageType("sms");
                        setShowCustomerSelection(true);
                      }}
                      className={`flex-1 flex items-center justify-center space-x-2 py-3 rounded-xl font-medium transition-all duration-300 ${
                        messageType === "sms"
                          ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      <MessageSquare className="w-5 h-5" />
                      <span>SMS</span>
                    </button>
                    <button
                      onClick={() => {
                        setMessageType("email");
                        setShowCustomerSelection(true);
                      }}
                      className={`flex-1 flex items-center justify-center space-x-2 py-3 rounded-xl font-medium transition-all duration-300 ${
                        messageType === "email"
                          ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      <Mail className="w-5 h-5" />
                      <span>Email</span>
                    </button>
                  </div>
                </div>

                {/* Selected Customer & Equipment Display */}
                {selectedCustomer && selectedEquipment && (
                  <div className="p-4 bg-blue-50 rounded-xl border border-blue-200 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-blue-600 font-medium">
                          Selected:
                        </p>
                        <p className="font-bold text-gray-800">
                          {selectedCustomer.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {selectedEquipment.model} (S/N:{" "}
                          {selectedEquipment.serialNumber})
                        </p>
                      </div>
                      <button
                        onClick={() => setShowCustomerSelection(true)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center space-x-1"
                      >
                        <Edit2 className="w-4 h-4" />
                        <span>Change</span>
                      </button>
                    </div>
                  </div>
                )}

                {selectedCustomer && selectedEquipment && (
                  <>
                    {/* Email Subject (only for email) */}
                    {messageType === "email" && (
                      <div className="animate-fadeIn">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Subject
                        </label>
                        <input
                          type="text"
                          value={emailSubject}
                          onChange={(e) => setEmailSubject(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Enter email subject..."
                        />
                      </div>
                    )}

                    {/* Message Mode */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Message Mode
                      </label>
                      <div className="flex space-x-4">
                        <button
                          onClick={() => setMessageMode("custom")}
                          className={`flex-1 py-3 rounded-xl font-medium transition-all duration-300 ${
                            messageMode === "custom"
                              ? "bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-lg"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          Custom Message
                        </button>
                        <button
                          onClick={() => setMessageMode("template")}
                          className={`flex-1 py-3 rounded-xl font-medium transition-all duration-300 ${
                            messageMode === "template"
                              ? "bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-lg"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          Use Template
                        </button>
                      </div>
                    </div>

                    {/* Message Content */}
                    {messageMode === "custom" ? (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Your Message
                        </label>
                        <textarea
                          value={customMessage}
                          onChange={(e) => setCustomMessage(e.target.value)}
                          rows="6"
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                          placeholder="Type your message here..."
                        ></textarea>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Select Template
                        </label>
                        <select
                          value={selectedTemplate}
                          onChange={(e) => setSelectedTemplate(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="pms_reminder">PMS Reminder</option>
                          <option value="warranty_expiry">
                            Warranty Expiry Notice
                          </option>
                          <option value="maintenance_complete">
                            Maintenance Complete
                          </option>
                          <option value="urgent_service">
                            Urgent Service Required
                          </option>
                        </select>
                        <div className="mt-3 p-4 bg-gray-50 rounded-xl">
                          <p className="text-sm text-gray-600">
                            {getPreviewMessage()}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Schedule Button */}
                    {!showScheduleFields && (
                      <button
                        onClick={() => setShowScheduleFields(true)}
                        className="w-full flex items-center justify-center space-x-2 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-all duration-300"
                      >
                        <Calendar className="w-5 h-5" />
                        <span>Schedule Message</span>
                      </button>
                    )}

                    {/* Schedule Options */}
                    {showScheduleFields && (
                      <div className="space-y-4 animate-fadeIn">
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-medium text-gray-700">
                            Schedule for later
                          </label>
                          <button
                            onClick={() => {
                              setShowScheduleFields(false);
                              setScheduledDate("");
                              setScheduledTime("");
                            }}
                            className="text-red-600 hover:text-red-700 text-sm font-medium"
                          >
                            Cancel Schedule
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Schedule Date
                            </label>
                            <input
                              type="date"
                              value={scheduledDate}
                              onChange={(e) => setScheduledDate(e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Schedule Time
                            </label>
                            <input
                              type="time"
                              value={scheduledTime}
                              onChange={(e) => setScheduledTime(e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Send Button */}
                    <button
                      onClick={handleSendMessage}
                      disabled={loading || backendStatus === "disconnected"}
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-5 h-5" />
                      <span>
                        {showScheduleFields && scheduledDate && scheduledTime
                          ? "Schedule Message"
                          : "Send Now"}
                      </span>
                    </button>

                    {backendStatus === "disconnected" && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-center">
                        <p className="text-red-600 text-sm">
                          ⚠️ Backend server not connected. Please start the
                          server.
                        </p>
                      </div>
                    )}
                  </>
                )}

                {!selectedCustomer && !selectedEquipment && (
                  <div className="text-center py-12">
                    <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">
                      Click SMS or Email to select a customer
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activePanel === "scheduled" && (
            <div className="p-8 animate-fadeIn">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">
                Scheduled Messages
              </h2>

              <div className="space-y-4">
                {scheduledMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300 animate-slideIn"
                  >
                    {editingScheduled === msg.id ? (
                      <div className="space-y-4">
                        {msg.type === "email" && (
                          <input
                            type="text"
                            value={msg.subject}
                            onChange={(e) => {
                              const updated = scheduledMessages.map((m) =>
                                m.id === msg.id
                                  ? { ...m, subject: e.target.value }
                                  : m
                              );
                              setScheduledMessages(updated);
                            }}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Subject"
                          />
                        )}
                        <textarea
                          value={msg.message}
                          onChange={(e) => {
                            const updated = scheduledMessages.map((m) =>
                              m.id === msg.id
                                ? { ...m, message: e.target.value }
                                : m
                            );
                            setScheduledMessages(updated);
                          }}
                          rows="4"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
                        />
                        <div className="flex space-x-2">
                          <button
                            onClick={() => setEditingScheduled(null)}
                            className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white py-2 rounded-lg font-medium hover:from-green-600 hover:to-emerald-700 flex items-center justify-center space-x-2"
                          >
                            <Check className="w-4 h-4" />
                            <span>Save</span>
                          </button>
                          <button
                            onClick={() => setEditingScheduled(null)}
                            className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-300 flex items-center justify-center space-x-2"
                          >
                            <X className="w-4 h-4" />
                            <span>Cancel</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-bold text-lg text-gray-800">
                              {msg.customer}
                            </h3>
                            <div className="flex items-center space-x-2 mt-1">
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-medium ${
                                  msg.type === "sms"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-blue-100 text-blue-700"
                                }`}
                              >
                                {msg.type.toUpperCase()}
                              </span>
                              <span className="text-sm text-gray-500">
                                {msg.equipment}
                              </span>
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => setEditingScheduled(msg.id)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Edit Message"
                            >
                              <Edit2 className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => deleteScheduledMessage(msg.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete Message"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                        {msg.type === "email" && msg.subject && (
                          <p className="text-sm font-semibold text-gray-700 mb-1">
                            Subject: {msg.subject}
                          </p>
                        )}
                        <p className="text-gray-600 mb-3">{msg.message}</p>
                        <div className="flex items-center text-sm text-gray-500">
                          <Clock className="w-4 h-4 mr-2" />
                          <span>
                            Scheduled for:{" "}
                            {new Date(msg.scheduledFor).toLocaleString()}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                ))}

                {scheduledMessages.length === 0 && (
                  <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                    <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No scheduled messages yet</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activePanel === "customers" && (
            <div className="p-8 animate-fadeIn">
              <h2 className="text-3xl font-bold text-gray-800 mb-6">
                Customer Database
              </h2>

              <div className="space-y-6">
                {customers.map((customer) => (
                  <div
                    key={customer.id}
                    className="bg-white rounded-2xl shadow-lg overflow-hidden"
                  >
                    <div
                      className="p-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white cursor-pointer hover:from-blue-700 hover:to-indigo-700 transition-all duration-300"
                      onClick={() =>
                        setSelectedCustomer(
                          selectedCustomer?.id === customer.id ? null : customer
                        )
                      }
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-bold mb-2">
                            {customer.name}
                          </h3>
                          <div className="flex items-center space-x-6 text-sm">
                            <div className="flex items-center space-x-2">
                              <Mail className="w-4 h-4" />
                              <span>{customer.email}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <MessageSquare className="w-4 h-4" />
                              <span>{customer.phone}</span>
                            </div>
                          </div>
                        </div>
                        <ChevronRight
                          className={`w-6 h-6 transition-transform duration-300 ${
                            selectedCustomer?.id === customer.id
                              ? "rotate-90"
                              : ""
                          }`}
                        />
                      </div>
                    </div>

                    {selectedCustomer?.id === customer.id && (
                      <div className="p-6 animate-fadeIn">
                        <h4 className="font-bold text-gray-800 mb-4 flex items-center">
                          <Settings className="w-5 h-5 mr-2" />
                          Equipment List ({customer.equipment.length})
                        </h4>
                        <div className="space-y-3">
                          {customer.equipment.map((eq) => {
                            const warrantyExpired =
                              new Date(eq.warrantyExpiry) < new Date();
                            const isExpanded = selectedEquipment?.id === eq.id;

                            return (
                              <div
                                key={eq.id}
                                className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow duration-300 cursor-pointer"
                                onClick={() =>
                                  setSelectedEquipment(isExpanded ? null : eq)
                                }
                              >
                                <div className="flex justify-between items-start">
                                  <div>
                                    <h5 className="font-bold text-gray-800">
                                      {eq.model}
                                    </h5>
                                    <p className="text-sm text-gray-500">
                                      S/N: {eq.serialNumber}
                                    </p>
                                  </div>
                                  <span
                                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                                      eq.status === "Active"
                                        ? "bg-green-100 text-green-700"
                                        : "bg-red-100 text-red-700"
                                    }`}
                                  >
                                    {eq.status}
                                  </span>
                                </div>

                                {isExpanded && (
                                  <div className="mt-4 pt-4 border-t border-gray-200 space-y-3 animate-fadeIn">
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                      <div>
                                        <p className="text-gray-500">
                                          Last PMS
                                        </p>
                                        <p className="font-medium text-gray-800">
                                          {new Date(
                                            eq.lastPMS
                                          ).toLocaleDateString()}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-gray-500">
                                          Next PMS Due
                                        </p>
                                        <p className="font-medium text-gray-800">
                                          {new Date(
                                            eq.nextPMS
                                          ).toLocaleDateString()}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-gray-500">
                                          Warranty Expiry
                                        </p>
                                        <p
                                          className={`font-medium ${
                                            warrantyExpired
                                              ? "text-red-600"
                                              : "text-gray-800"
                                          }`}
                                        >
                                          {new Date(
                                            eq.warrantyExpiry
                                          ).toLocaleDateString()}
                                          {warrantyExpired && " (Expired)"}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-gray-500">Status</p>
                                        <p
                                          className={`font-medium ${
                                            eq.status === "Active"
                                              ? "text-green-600"
                                              : "text-red-600"
                                          }`}
                                        >
                                          {eq.status}
                                        </p>
                                      </div>
                                    </div>

                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingEquipment({
                                          ...eq,
                                          customerId: customer.id,
                                        });
                                        setShowEquipmentModal(true);
                                      }}
                                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-2 rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 transition-all duration-300 flex items-center justify-center space-x-2"
                                    >
                                      <Edit2 className="w-4 h-4" />
                                      <span>Edit PMS Schedule</span>
                                    </button>

                                    {eq.status === "Maintenance Due" && (
                                      <div className="flex items-start space-x-2 p-3 bg-red-50 rounded-lg border border-red-200">
                                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                                        <div>
                                          <p className="text-sm font-medium text-red-800">
                                            Maintenance Overdue
                                          </p>
                                          <p className="text-xs text-red-600 mt-1">
                                            {warrantyExpired
                                              ? "Equipment is out of warranty"
                                              : "Equipment is under warranty"}
                                          </p>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationSystem;
