const User = require('../models/User');
const StudentRequest = require('../models/StudentRequest');

exports.getAdminStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalTeachers = await User.countDocuments({ role: 'teacher' });
    const pendingRequests = await StudentRequest.countDocuments({ status: 'pending' });
    const totalUsers = await User.countDocuments();

    res.json({
      totalStudents,
      totalTeachers,
      pendingRequests,
      totalUsers
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};
