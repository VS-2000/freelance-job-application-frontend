import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import API from "../api/axios";
import toast from "react-hot-toast";
import { FaChartLine, FaWallet, FaUsers, FaCheckCircle, FaShieldAlt, FaTrash, FaPlus, FaTimes, FaBriefcase, FaLayerGroup, FaCalendarAlt, FaExclamationCircle, FaEdit, FaSync } from "react-icons/fa";

const AdminPanel = () => {
  const [stats, setStats] = useState({});
  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [adminJobs, setAdminJobs] = useState([]);
  const [activeTab, setActiveTab] = useState("stats");
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState("all");
  const [showPostJobModal, setShowPostJobModal] = useState(false);
  const [showEditJobModal, setShowEditJobModal] = useState(false);
  const [jobPostLoading, setJobPostLoading] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [selectedJobProposals, setSelectedJobProposals] = useState(null);
  const [showProposalsModal, setShowProposalsModal] = useState(false);

  const [newJobData, setNewJobData] = useState({
    title: "",
    description: "",
    budget: "",
    category: "Web Dev",
    experienceLevel: "Intermediate",
    deadline: ""
  });

  const categories = ["Web Dev", "Design", "Writing", "Marketing", "Data Science", "Others"];
  const levels = ["Entry", "Intermediate", "Expert"];

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, paymentsRes, usersRes, jobsRes, adminJobsRes] = await Promise.all([
        API.get("/admin/stats"),
        API.get("/admin/payments"),
        API.get("/admin/users"),
        API.get("/admin/jobs"),
        API.get("/admin/my-jobs")
      ]);
      setStats(statsRes.data);
      setPayments(paymentsRes.data);
      setUsers(usersRes.data);
      setJobs(jobsRes.data);
      setAdminJobs(adminJobsRes.data);
    } catch (err) {
      console.error("Admin data fetch failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleVerify = async (userId) => {
    try {
      const res = await API.put(`/admin/verify/${userId}`);
      const updatedUser = res.data.user;
      toast.success(res.data.message);
      setUsers(users.map(u => u._id === userId ? { ...u, isVerified: updatedUser.isVerified } : u));
    } catch (err) {
      console.error("Verification error:", err);
      toast.error("Process failed: " + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user? This cannot be undone.")) return;
    try {
      await API.delete(`/admin/users/${userId}`);
      setUsers(users.filter(u => u._id !== userId));
      toast.success("User removed");
    } catch (err) {
      toast.error("Failed to delete user");
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm("Are you sure you want to delete this job?")) return;
    try {
      await API.delete(`/admin/jobs/${jobId}`);
      setJobs(jobs.filter(j => j._id !== jobId));
      setAdminJobs(adminJobs.filter(j => j._id !== jobId));
      toast.success("Job deleted");
    } catch (err) {
      toast.error("Failed to delete job");
    }
  };

  const handleUpdatePaymentStatus = async (paymentId, status) => {
    try {
      await API.put(`/admin/payments/${paymentId}`, { status });
      setPayments(payments.map(p => p._id === paymentId ? { ...p, status } : p));
      toast.success("Status updated");
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    setJobPostLoading(true);
    try {
      await API.post("/jobs", { ...newJobData, budget: Number(newJobData.budget) });
      toast.success("Job posted successfully!");
      setShowPostJobModal(false);
      setNewJobData({
        title: "",
        description: "",
        budget: "",
        category: "Web Dev",
        experienceLevel: "Intermediate",
        deadline: ""
      });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to post job");
    } finally {
      setJobPostLoading(false);
    }
  };

  const handleEditJob = (job) => {
    setEditingJob(job);
    setNewJobData({
      title: job.title,
      description: job.description,
      budget: job.budget,
      category: job.category,
      experienceLevel: job.experienceLevel,
      deadline: job.deadline ? job.deadline.split('T')[0] : ""
    });
    setShowEditJobModal(true);
  };

  const handleUpdateJob = async (e) => {
    e.preventDefault();
    setJobPostLoading(true);
    try {
      await API.put(`/jobs/${editingJob._id}`, { ...newJobData, budget: Number(newJobData.budget) });
      toast.success("Job updated successfully!");
      setShowEditJobModal(false);
      setEditingJob(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update job");
    } finally {
      setJobPostLoading(false);
    }
  };

  const handleRepost = async (job) => {
    // Reposting: set status to open and set a new deadline (7 days from now)
    const newDeadline = new Date();
    newDeadline.setDate(newDeadline.getDate() + 7);

    setJobPostLoading(true);
    try {
      await API.put(`/jobs/${job._id}`, {
        status: "open",
        deadline: newDeadline.toISOString().split('T')[0]
      });
      toast.success("Job reposted for 7 more days!");
      fetchData();
    } catch (err) {
      toast.error("Failed to repost job");
    } finally {
      setJobPostLoading(false);
    }
  };

  const handleAcceptProposal = async (jobId, proposalId) => {
    try {
      await API.put(`/jobs/${jobId}/accept/${proposalId}`);
      toast.success("Proposal accepted!");
      fetchData();
      setShowProposalsModal(false);
    } catch (err) {
      toast.error("Failed to accept proposal");
    }
  };

  const handleDeclineProposal = async (jobId, proposalId) => {
    try {
      await API.put(`/jobs/${jobId}/decline/${proposalId}`);
      toast.success("Proposal declined");
      fetchData();
    } catch (err) {
      toast.error("Failed to decline proposal");
    }
  };

  const handleApproveWork = async (jobId) => {
    if (!window.confirm("Approve work and release escrowed funds to the freelancer?")) return;
    try {
      await API.put(`/jobs/${jobId}/approve`);
      toast.success("Work approved and funds released!");
      fetchData();
    } catch (err) {
      toast.error("Failed to approve work");
    }
  };

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center text-purple-600 font-black animate-pulse">ACCESSING SECURE ADMIN INTERFACE...</div>;

  return (
    <div className="min-h-screen bg-black pb-20">
      <div className="bg-gray-900 border-b border-gray-800 mb-8">
        <div className="max-w-7xl mx-auto px-6 py-10 flex justify-between items-center relative overflow-hidden">
          <div className="relative z-10">
            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-3xl font-black text-white flex items-center gap-3"
            >
              <FaShieldAlt className="text-purple-600" /> Admin Command Center
            </motion.h1>
            <p className="text-gray-400 font-medium mt-1">Platform-wide overview and management tools.</p>
          </div>
          <div className="flex gap-4 relative z-10">
            <button
              onClick={() => setShowPostJobModal(true)}
              className="bg-purple-600 text-white px-6 py-3 rounded-2xl font-black text-sm hover:bg-white hover:text-black transition-all flex items-center gap-2 shadow-lg shadow-purple-900/30 hover:scale-105 active:scale-95"
            >
              <FaPlus /> Post Direct Job
            </button>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 blur-[80px] rounded-full -mr-20 -mt-20"></div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6">
        <div className="flex gap-4 mb-8 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-gray-800">
          {[
            { id: "stats", label: "Stats Overview", icon: FaChartLine },
            { id: "payments", label: "Payment Ledger", icon: FaWallet },
            { id: "users", label: "User Management", icon: FaUsers },
            { id: "jobs", label: "All Job Postings", icon: FaShieldAlt },
            { id: "my-jobs", label: "Admin Postings", icon: FaBriefcase },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-black transition-all border whitespace-nowrap ${activeTab === tab.id ? 'bg-purple-600 text-white border-purple-500 shadow-xl shadow-purple-900/30' : 'bg-gray-900 text-gray-400 hover:text-white border-gray-800'
                }`}
            >
              <tab.icon /> {tab.label}
            </button>
          ))}
        </div>

        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <AnimatePresence mode="wait">
            {activeTab === "stats" && (
              <motion.div key="stats" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <StatCard title="Total Platform Users" value={stats.totalUsers} icon={<FaUsers />} color="blue" />
                <StatCard title="Active Job Listings" value={stats.totalJobs} icon={<FaChartLine />} color="purple" />
                <StatCard title="Total Escrow Value" value={`\u20B9${stats.totalEscrow?.toLocaleString()}`} icon={<FaWallet />} color="green" />
              </motion.div>
            )}

            {(activeTab === "jobs" || activeTab === "my-jobs") && (
              <motion.div key={activeTab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="bg-gray-900 rounded-[32px] shadow-2xl border border-gray-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-black text-gray-400 uppercase text-[10px] font-black tracking-widest border-b border-gray-800">
                      <tr>
                        <th className="px-8 py-6">Job Info</th>
                        <th className="px-8 py-6">Creator</th>
                        <th className="px-8 py-6">Assigned To</th>
                        <th className="px-8 py-6">Budget</th>
                        <th className="px-8 py-6">Status</th>
                        <th className="px-8 py-6 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800 font-medium text-sm text-gray-300">
                      {(activeTab === "jobs" ? jobs : adminJobs).map((j) => (
                        <tr key={j._id} className="hover:bg-black/30 transition-colors">
                          <td className="px-8 py-6 max-w-xs">
                            <div className="font-bold text-white truncate">{j.title}</div>
                            <div className="text-[10px] text-gray-500 uppercase tracking-widest">{j.category}</div>
                          </td>
                          <td className="px-8 py-6 text-gray-300">
                            {j.client?.name}
                            {activeTab === "jobs" && j.client?.role === "admin" && <span className="ml-2 text-[8px] bg-purple-900/50 text-purple-400 px-2 py-0.5 rounded border border-purple-800">ADMIN</span>}
                          </td>
                          <td className="px-8 py-6 italic text-gray-500">{j.freelancer?.name || "Unassigned"}</td>
                          <td className="px-8 py-6 font-black text-white">\u20B9{j.budget?.toLocaleString()}</td>
                          <td className="px-8 py-6">
                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${j.status === 'open' ? 'bg-green-900/30 text-green-400 border border-green-900' :
                              j.status === 'in-progress' ? 'bg-blue-900/30 text-blue-400 border border-blue-900' :
                                'bg-gray-900 text-gray-500 border border-gray-800'
                              }`}>
                              {j.status}
                            </span>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex items-center justify-center gap-3">
                              {activeTab === "my-jobs" && (
                                <>
                                  {j.status === 'open' && (
                                    <button
                                      onClick={() => { setSelectedJobProposals(j); setShowProposalsModal(true); }}
                                      className="relative bg-black border border-gray-800 text-purple-400 p-2.5 rounded-xl hover:bg-purple-900/20 transition-all flex items-center justify-center group"
                                      title="Manage Proposals"
                                    >
                                      <FaUsers className="text-lg" />
                                      {j.proposals?.length > 0 && (
                                        <span className="bg-purple-600 text-white text-[8px] px-1.5 py-0.5 rounded-full absolute -top-2 -right-2 border border-black font-black">
                                          {j.proposals.length}
                                        </span>
                                      )}
                                    </button>
                                  )}

                                  {j.status === 'in-progress' && (!j.payment || j.payment.status !== 'escrow') && (
                                    <a
                                      href={`/payment/${j._id}`}
                                      className="bg-purple-600/20 text-purple-400 border border-purple-900/50 p-2.5 rounded-xl hover:bg-purple-600 hover:text-white transition-all flex items-center justify-center group"
                                      title="Proceed to Escrow Payment"
                                    >
                                      <FaWallet className="text-lg" />
                                    </a>
                                  )}

                                  {j.status === 'in-progress' && j.payment?.status === 'escrow' && j.submission && (
                                    <button
                                      onClick={() => handleApproveWork(j._id)}
                                      className="bg-green-600/20 text-green-400 border border-green-900/50 p-2.5 rounded-xl hover:bg-green-600 hover:text-white transition-all flex items-center justify-center group"
                                      title="Approve Work & Release Funds"
                                    >
                                      <FaCheckCircle className="text-lg" />
                                    </button>
                                  )}

                                  <button onClick={() => handleEditJob(j)} className="text-blue-400 hover:text-blue-300 p-2 transition-colors" title="Edit Job">
                                    <FaEdit />
                                  </button>
                                  <button onClick={() => handleRepost(j)} className="text-green-400 hover:text-green-300 p-2 transition-colors" title="Repost (7 Days)">
                                    <FaSync className={jobPostLoading ? "animate-spin" : ""} />
                                  </button>
                                </>
                              )}
                              <button onClick={() => handleDeleteJob(j._id)} className="text-red-500 hover:text-red-400 p-2 transition-colors" title="Delete Job">
                                <FaTrash />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(activeTab === "my-jobs" && adminJobs.length === 0) && (
                        <tr>
                          <td colSpan="6" className="px-8 py-20 text-center text-gray-500 italic">No direct jobs posted by you yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {activeTab === "payments" && (
              <motion.div key="payments" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="bg-gray-900 rounded-[32px] shadow-2xl border border-gray-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-black text-gray-400 uppercase text-[10px] font-black tracking-widest border-b border-gray-800">
                      <tr>
                        <th className="px-8 py-6">Transaction ID</th>
                        <th className="px-8 py-6">Participants</th>
                        <th className="px-8 py-6">Job Title</th>
                        <th className="px-8 py-6">Amount</th>
                        <th className="px-8 py-6">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800 font-medium text-sm text-gray-300">
                      {payments.map((p) => (
                        <tr key={p._id} className="hover:bg-black/30 transition-colors">
                          <td className="px-8 py-6 font-mono text-xs text-gray-500">{p._id}</td>
                          <td className="px-8 py-6">
                            <div className="text-white font-bold">{p.client?.name}</div>
                            <div className="text-xs text-purple-400">→ {p.freelancer?.name}</div>
                          </td>
                          <td className="px-8 py-6 text-gray-400">{p.job?.title}</td>
                          <td className="px-8 py-6 font-black text-white">\u20B9{p.amount}</td>
                          <td className="px-8 py-6">
                            <select
                              value={p.status}
                              onChange={(e) => handleUpdatePaymentStatus(p._id, e.target.value)}
                              className={`bg-black text-[10px] font-black uppercase tracking-wider px-4 py-1.5 rounded-full border outline-none ${p.status === 'released' ? 'text-green-400 border-green-900' :
                                p.status === 'escrow' ? 'text-yellow-500 border-yellow-900' :
                                  'text-red-400 border-red-900'
                                }`}
                            >
                              <option value="escrow">Escrow</option>
                              <option value="released">Released</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {activeTab === "users" && (
              <motion.div key="users" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="bg-gray-900 rounded-[32px] shadow-2xl border border-gray-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-black text-gray-400 uppercase text-[10px] font-black tracking-widest border-b border-gray-800">
                      <tr>
                        <th className="px-8 py-6">User Details</th>
                        <th className="px-8 py-6">
                          <select
                            className="bg-transparent border-none outline-none cursor-pointer hover:text-white"
                            value={filterRole}
                            onChange={(e) => setFilterRole(e.target.value)}
                          >
                            <option value="all">Role (All)</option>
                            <option value="client">Clients</option>
                            <option value="freelancer">Freelancers</option>
                          </select>
                        </th>
                        <th className="px-8 py-6">Verified</th>
                        <th className="px-8 py-6">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800 font-medium text-sm text-gray-300">
                      {users
                        .filter(u => filterRole === "all" || u.role === filterRole)
                        .map((u) => (
                          <tr key={u._id} className="hover:bg-black/30 transition-colors">
                            <td className="px-8 py-6">
                              <div className="font-bold text-white">{u.name}</div>
                              <div className="text-xs text-gray-500">{u.email}</div>
                            </td>
                            <td className="px-8 py-6 uppercase text-[10px] font-black tracking-widest text-gray-500">{u.role}</td>
                            <td className="px-8 py-6">
                              {u.isVerified ? (
                                <FaCheckCircle className="text-green-500 text-xl" />
                              ) : (
                                <span className="text-gray-600 font-bold italic opacity-50 uppercase text-[10px]">Pending</span>
                              )}
                            </td>
                            <td className="px-8 py-6 flex gap-2">
                              <button
                                onClick={() => handleVerify(u._id)}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-colors ${u.isVerified
                                    ? "bg-red-900/20 text-red-500 border border-red-900/50 hover:bg-red-500 hover:text-white"
                                    : "bg-purple-600 text-white hover:bg-purple-500"
                                  }`}
                              >
                                {u.isVerified ? "Unverify" : "Verify"}
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u._id)}
                                className="bg-transparent text-gray-600 hover:text-red-500 p-2 transition-colors"
                                title="Delete User"
                              >
                                <FaTrash />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* POST / EDIT JOB MODAL */}
      <AnimatePresence>
        {(showPostJobModal || showEditJobModal) && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-gray-900 border border-gray-800 w-full max-w-2xl rounded-[40px] shadow-2xl shadow-purple-900/40 max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-gray-900 p-8 border-b border-gray-800 flex justify-between items-center z-10">
                <div>
                  <h2 className="text-2xl font-black text-white flex items-center gap-3">
                    {showEditJobModal ? <FaEdit className="text-blue-500" /> : <FaPlus className="text-purple-600" />}
                    {showEditJobModal ? "Edit Platform Job" : "Post New Platform Job"}
                  </h2>
                  <p className="text-gray-400 text-sm mt-1">Changes are live immediately upon saving.</p>
                </div>
                <button onClick={() => { setShowPostJobModal(false); setShowEditJobModal(false); setEditingJob(null); }} className="bg-black/50 text-gray-500 hover:text-white p-3 rounded-full transition-colors border border-gray-800">
                  <FaTimes />
                </button>
              </div>

              <form onSubmit={showEditJobModal ? handleUpdateJob : handlePostJob} className="p-8 space-y-6">
                <div>
                  <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Project Title</label>
                  <input
                    required
                    className="w-full bg-black border-2 border-gray-800 focus:border-purple-600 rounded-2xl p-4 text-white font-bold focus:outline-none transition-all"
                    placeholder="e.g. Critical Platform Security Audit"
                    value={newJobData.title}
                    onChange={(e) => setNewJobData({ ...newJobData, title: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Description</label>
                  <textarea
                    required
                    className="w-full bg-black border-2 border-gray-800 focus:border-purple-600 rounded-2xl p-4 text-white font-medium focus:outline-none transition-all min-h-[120px]"
                    placeholder="Detailed project requirements..."
                    value={newJobData.description}
                    onChange={(e) => setNewJobData({ ...newJobData, description: e.target.value })}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <FaLayerGroup className="text-purple-400" /> Category
                    </label>
                    <select
                      className="w-full bg-black border-2 border-gray-800 rounded-2xl p-4 text-white font-bold focus:border-purple-600 focus:outline-none transition-all appearance-none cursor-pointer"
                      value={newJobData.category}
                      onChange={(e) => setNewJobData({ ...newJobData, category: e.target.value })}
                    >
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <FaBriefcase className="text-purple-400" /> Experience
                    </label>
                    <select
                      className="w-full bg-black border-2 border-gray-800 rounded-2xl p-4 text-white font-bold focus:border-purple-600 focus:outline-none transition-all appearance-none cursor-pointer"
                      value={newJobData.experienceLevel}
                      onChange={(e) => setNewJobData({ ...newJobData, experienceLevel: e.target.value })}
                    >
                      {levels.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Budget (₹)</label>
                    <input
                      required
                      type="number"
                      className="w-full bg-black border-2 border-gray-800 focus:border-purple-600 rounded-2xl p-4 text-white font-black focus:outline-none transition-all"
                      placeholder="5000"
                      value={newJobData.budget}
                      onChange={(e) => setNewJobData({ ...newJobData, budget: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <FaCalendarAlt className="text-purple-400" /> Deadline
                    </label>
                    <input
                      required
                      type="date"
                      className="w-full bg-black border-2 border-gray-800 focus:border-purple-600 rounded-2xl p-4 text-white font-bold focus:outline-none transition-all [color-scheme:dark]"
                      value={newJobData.deadline}
                      onChange={(e) => setNewJobData({ ...newJobData, deadline: e.target.value })}
                      min={new Date().toISOString().split("T")[0]}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={jobPostLoading}
                  className={`w-full ${showEditJobModal ? 'bg-blue-600' : 'bg-purple-600'} text-white py-5 rounded-2xl font-black text-lg hover:bg-white hover:text-black transition-all shadow-xl disabled:opacity-50`}
                >
                  {jobPostLoading ? "Saving..." : (showEditJobModal ? "Update Platform Job" : "Publish Job from Admin Account")}
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {/* PROPOSALS MANAGEMENT MODAL */}
        {showProposalsModal && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-gray-900 border border-gray-800 w-full max-w-4xl rounded-[40px] shadow-2xl shadow-purple-900/40 max-h-[85vh] flex flex-col"
            >
              <div className="p-8 border-b border-gray-800 flex justify-between items-center shrink-0">
                <div>
                  <h2 className="text-2xl font-black text-white flex items-center gap-3">
                    <FaUsers className="text-purple-500" /> Manage Proposals
                  </h2>
                  <p className="text-gray-400 text-sm mt-1 truncate max-w-md">Project: {selectedJobProposals?.title}</p>
                </div>
                <button onClick={() => { setShowProposalsModal(false); setSelectedJobProposals(null); }} className="bg-black/50 text-gray-500 hover:text-white p-3 rounded-full transition-colors border border-gray-800">
                  <FaTimes />
                </button>
              </div>

              <div className="p-8 overflow-y-auto space-y-6">
                {selectedJobProposals?.proposals?.length === 0 ? (
                  <div className="text-center py-20 bg-black/20 rounded-3xl border border-dashed border-gray-800">
                    <FaExclamationCircle className="text-gray-700 text-4xl mx-auto mb-4" />
                    <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">No proposals received yet.</p>
                  </div>
                ) : (
                  selectedJobProposals?.proposals?.map((p) => (
                    <div key={p._id} className="bg-black/40 border border-gray-800 p-6 rounded-3xl flex flex-col md:flex-row gap-6 hover:border-gray-700 transition-all">
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center text-purple-400 font-black border border-gray-700 text-xl overflow-hidden">
                              {p.freelancer?.profilePicture ? <img src={p.freelancer.profilePicture} className="w-full h-full object-cover" /> : p.freelancer?.name.charAt(0)}
                            </div>
                            <div>
                              <div className="font-black text-white text-lg">{p.freelancer?.name}</div>
                              <div className="text-xs text-purple-400 font-bold uppercase tracking-widest">{p.freelancer?.email}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-black text-white">₹{p.bidAmount?.toLocaleString()}</div>
                            <div className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Proposed Bid</div>
                          </div>
                        </div>
                        <p className="text-gray-400 text-sm bg-black/60 p-5 rounded-2xl italic border border-gray-800 mb-6 leading-relaxed">
                          "{p.coverLetter}"
                        </p>

                        <div className="flex gap-4">
                          {p.status === 'pending' || p.status === 'rejected' ? (
                            <>
                              <button
                                onClick={() => handleAcceptProposal(selectedJobProposals._id, p._id)}
                                className="flex-1 bg-white text-black py-4 rounded-2xl font-black hover:bg-purple-600 hover:text-white transition-all text-sm uppercase tracking-widest"
                              >
                                {p.status === 'accepted' ? 'Contracted' : 'Accept & Award'}
                              </button>
                              {p.status !== 'rejected' && (
                                <button
                                  onClick={() => handleDeclineProposal(selectedJobProposals._id, p._id)}
                                  className="flex-1 bg-black text-gray-500 py-4 rounded-2xl font-black border border-gray-800 hover:border-red-500 hover:text-red-500 transition-all text-sm uppercase tracking-widest"
                                >
                                  Decline
                                </button>
                              )}
                            </>
                          ) : (
                            <div className="w-full py-4 text-center bg-green-900/20 text-green-400 border border-green-900/50 rounded-2xl font-black uppercase tracking-widest">
                              PROPOSAL ACCEPTED
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const StatCard = ({ title, value, icon, color }) => {
  const colors = {
    blue: "bg-blue-900/20 text-blue-400 border-blue-900/50",
    purple: "bg-purple-900/20 text-purple-400 border-purple-900/50",
    green: "bg-green-900/20 text-green-400 border-green-900/50"
  };
  return (
    <div className={`p-8 rounded-[32px] bg-gray-900 border border-gray-800 shadow-xl`}>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl mb-6 border ${colors[color]}`}>
        {icon}
      </div>
      <div className="text-3xl font-black text-white mb-1">{value}</div>
      <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">{title}</div>
    </div>
  );
};

export default AdminPanel;
