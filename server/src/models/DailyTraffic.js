import mongoose from 'mongoose';

const dailyTrafficSchema = new mongoose.Schema({
  date: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  pageViews: {
    type: Number,
    default: 0,
    min: 0,
  },
  uniqueVisitors: {
    type: Number,
    default: 0,
    min: 0,
  },
  deviceCounts: {
    type: Map,
    of: Number,
    default: () => ({}),
  },
  osCounts: {
    type: Map,
    of: Number,
    default: () => ({}),
  },
  browserCounts: {
    type: Map,
    of: Number,
    default: () => ({}),
  },
});

export const DailyTraffic = mongoose.model('DailyTraffic', dailyTrafficSchema);
