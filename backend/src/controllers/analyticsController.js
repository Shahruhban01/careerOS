import mongoose from 'mongoose';
import JobApplication, { PIPELINE_STAGES } from '../models/JobApplication.js';
import Interview from '../models/Interview.js';
import AppError from '../utils/AppError.js';

export const getAnalyticsOverview = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;

    // 1. Pipeline Distribution
    const pipelineData = await JobApplication.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    
    // Ensure all stages exist in the result, even if 0
    const pipelineCounts = PIPELINE_STAGES.map(stage => {
      const found = pipelineData.find(d => d._id === stage);
      return { stage, count: found ? found.count : 0 };
    });

    // 2. Global Conversion Rates
    const totalApplications = pipelineData.reduce((acc, curr) => acc + curr.count, 0);
    
    // An application that reached 'Callback' or any interview stage implies it got an interview.
    // For simplicity, let's count actual Interview documents scheduled for this user.
    const totalInterviews = await Interview.countDocuments({ user: userId });
    
    const offerStages = ['Offer', 'Joined'];
    const totalOffers = pipelineData.filter(d => offerStages.includes(d._id)).reduce((acc, curr) => acc + curr.count, 0);

    const interviewRate = totalApplications > 0 ? ((totalInterviews / totalApplications) * 100).toFixed(1) : 0;
    const offerRate = totalApplications > 0 ? ((totalOffers / totalApplications) * 100).toFixed(1) : 0;

    // 3. Platform Success (Where do callbacks come from?)
    const platformData = await JobApplication.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId), platform: { $ne: '' }, platform: { $ne: null } } },
      { 
        $group: { 
          _id: '$platform', 
          total: { $sum: 1 },
          interviews: { 
            $sum: { 
              $cond: [{ $in: ['$status', ['Callback', 'OA', 'HR', 'Technical', 'Manager', 'Offer', 'Joined']] }, 1, 0] 
            } 
          }
        } 
      },
      { $sort: { total: -1 } },
      { $limit: 10 }
    ]);

    // 4. Monthly Activity Timeline (Last 6 Months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1); // Start of that month

    const timelineData = await JobApplication.aggregate([
      { 
        $match: { 
          user: new mongoose.Types.ObjectId(userId),
          createdAt: { $gte: sixMonthsAgo } 
        } 
      },
      {
        $group: {
          _id: { 
            year: { $year: '$createdAt' }, 
            month: { $month: '$createdAt' } 
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Format timeline to "MMM YYYY"
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const formattedTimeline = timelineData.map(t => ({
      month: `${monthNames[t._id.month - 1]} ${t._id.year}`,
      count: t.count
    }));

    return res.status(200).json({
      status: 'success',
      data: {
        summary: {
          totalApplications,
          totalInterviews,
          totalOffers,
          interviewRate: Number(interviewRate),
          offerRate: Number(offerRate)
        },
        pipeline: pipelineCounts,
        platforms: platformData.map(p => ({ platform: p._id, total: p.total, interviews: p.interviews })),
        timeline: formattedTimeline
      }
    });

  } catch (err) {
    next(err);
  }
};
