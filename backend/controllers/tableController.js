const Table = require('../models/Table');
const Guest = require('../models/Guest');
const Event = require('../models/Event');
const { logAudit } = require('../utils/helpers');

exports.getTables = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.eventId) filter.eventId = req.query.eventId;

    const tables = await Table.find(filter).populate('eventId', 'name').sort({ tableNumber: 1 });
    const guestCounts = await Guest.aggregate([
      { $match: { tableId: { $ne: null } } },
      { $group: { _id: '$tableId', count: { $sum: 1 } } },
    ]);

    const countMap = new Map(guestCounts.map((g) => [String(g._id), g.count]));

    const enriched = tables.map((t) => ({
      ...t.toObject(),
      occupiedCount: countMap.get(String(t._id)) || 0,
    }));

    res.json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
};

exports.createTable = async (req, res, next) => {
  try {
    let { eventId } = req.body;
    if (!eventId) {
      const defaultEvent = await Event.findOne({ isDefault: true }) || (await Event.findOne());
      if (!defaultEvent) {
        return res.status(400).json({ success: false, message: 'Please create an event first' });
      }
      eventId = defaultEvent._id;
    }

    const table = await Table.create({ ...req.body, eventId });
    await logAudit(req.admin, 'CREATE_TABLE', 'Table', table._id, `Created Table ${table.tableNumber}`, req.ip);
    res.status(201).json({ success: true, data: { ...table.toObject(), occupiedCount: 0 } });
  } catch (error) {
    next(error);
  }
};

exports.updateTable = async (req, res, next) => {
  try {
    const table = await Table.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }
    await logAudit(req.admin, 'UPDATE_TABLE', 'Table', table._id, `Updated Table ${table.tableNumber}`, req.ip);
    res.json({ success: true, data: table });
  } catch (error) {
    next(error);
  }
};

exports.deleteTable = async (req, res, next) => {
  try {
    const table = await Table.findByIdAndDelete(req.params.id);
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }
    await Guest.updateMany({ tableId: table._id }, { $set: { tableId: null } });
    await logAudit(req.admin, 'DELETE_TABLE', 'Table', table._id, `Deleted Table ${table.tableNumber}`, req.ip);
    res.json({ success: true, message: 'Table deleted and guests unassigned' });
  } catch (error) {
    next(error);
  }
};

exports.getTableGuests = async (req, res, next) => {
  try {
    const guests = await Guest.find({ tableId: req.params.id }).sort({ fullName: 1 });
    res.json({ success: true, data: guests });
  } catch (error) {
    next(error);
  }
};

exports.assignGuestToTable = async (req, res, next) => {
  try {
    const { guestId, tableId } = req.body;
    const guest = await Guest.findById(guestId);
    if (!guest) {
      return res.status(404).json({ success: false, message: 'Guest not found' });
    }

    if (!tableId) {
      guest.tableId = null;
      await guest.save();
      await logAudit(req.admin, 'UNASSIGN_TABLE', 'Guest', guest._id, `Unassigned table from ${guest.fullName}`, req.ip);
      return res.json({ success: true, data: guest });
    }

    const table = await Table.findById(tableId);
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    const currentOccupancy = await Guest.countDocuments({ tableId: table._id, _id: { $ne: guest._id } });
    if (currentOccupancy >= table.capacity) {
      return res.status(400).json({
        success: false,
        message: `Table ${table.tableNumber} is full (${currentOccupancy}/${table.capacity})`,
      });
    }

    guest.tableId = table._id;
    await guest.save();

    await logAudit(req.admin, 'ASSIGN_TABLE', 'Guest', guest._id, `Assigned ${guest.fullName} to Table ${table.tableNumber}`, req.ip);
    const populated = await Guest.findById(guest._id).populate('tableId', 'tableNumber blockOrHall');
    res.json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};
