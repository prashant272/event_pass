const Event = require('../models/Event');
const { logAudit } = require('../utils/helpers');

exports.getEvents = async (req, res, next) => {
  try {
    const events = await Event.find().sort({ isDefault: -1, createdAt: -1 });
    res.json({ success: true, data: events });
  } catch (error) {
    next(error);
  }
};

exports.createEvent = async (req, res, next) => {
  try {
    const { isDefault } = req.body;
    if (isDefault) {
      await Event.updateMany({}, { isDefault: false });
    }
    const event = await Event.create(req.body);
    await logAudit(req.admin, 'CREATE_EVENT', 'Event', event._id, `Created event: ${event.name}`, req.ip);
    res.status(201).json({ success: true, data: event });
  } catch (error) {
    next(error);
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    if (req.body.isDefault) {
      await Event.updateMany({ _id: { $ne: req.params.id } }, { isDefault: false });
    }
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    await logAudit(req.admin, 'UPDATE_EVENT', 'Event', event._id, `Updated event: ${event.name}`, req.ip);
    res.json({ success: true, data: event });
  } catch (error) {
    next(error);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    await logAudit(req.admin, 'DELETE_EVENT', 'Event', event._id, `Deleted event: ${event.name}`, req.ip);
    res.json({ success: true, message: 'Event deleted successfully' });
  } catch (error) {
    next(error);
  }
};
