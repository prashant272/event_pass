const xlsx = require('xlsx');
const Guest = require('../models/Guest');
const Event = require('../models/Event');
const Table = require('../models/Table');
const { generateGuestId, normalizeMobile, logAudit } = require('../utils/helpers');

exports.getGuests = async (req, res, next) => {
  try {
    const { search, status, eventId, tableId, page = 1, limit = 20 } = req.query;
    const query = {};

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { fullName: regex },
        { mobile: regex },
        { email: regex },
        { guestId: regex },
        { company: regex },
      ];
    }
    if (status) query.status = status;
    if (eventId) query.eventId = eventId;
    if (tableId === 'unassigned') query.tableId = null;
    else if (tableId) query.tableId = tableId;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, parseInt(limit, 10));
    const skip = (pageNum - 1) * limitNum;

    const [guests, total] = await Promise.all([
      Guest.find(query)
        .populate('tableId', 'tableNumber blockOrHall')
        .populate('eventId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Guest.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: guests,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.createGuest = async (req, res, next) => {
  try {
    const { guestId, passNumbers, numberOfPeople, fullName, mobile, email, company, designation, eventId, tableId, seatingInfo, status, customFields } = req.body;
    const cleanMobile = normalizeMobile(mobile);
    if (!cleanMobile || cleanMobile.length < 10) {
      return res.status(400).json({ success: false, message: 'Valid 10-digit mobile number is required' });
    }

    let targetEventId = eventId;
    if (!targetEventId) {
      const defaultEvent = await Event.findOne({ isDefault: true }) || (await Event.findOne());
      if (!defaultEvent) {
        return res.status(400).json({ success: false, message: 'Please create an event first' });
      }
      targetEventId = defaultEvent._id;
    }

    if (tableId) {
      const table = await Table.findById(tableId);
      if (!table) return res.status(404).json({ success: false, message: 'Table not found' });
      const count = await Guest.countDocuments({ tableId });
      if (count >= table.capacity) {
        return res.status(400).json({ success: false, message: `Table ${table.tableNumber} is at full capacity` });
      }
    }

    const cleanPassNumbers = Array.isArray(passNumbers)
      ? passNumbers.map((p) => String(p).trim()).filter(Boolean)
      : [];
    const finalGuestId = cleanPassNumbers[0] || (guestId && guestId.trim() ? guestId.trim() : generateGuestId());
    if (cleanPassNumbers.length === 0) {
      cleanPassNumbers.push(finalGuestId);
    }

    const guest = await Guest.create({
      guestId: finalGuestId,
      passNumbers: cleanPassNumbers,
      numberOfPeople: Math.max(1, Number(numberOfPeople) || cleanPassNumbers.length || 1),
      fullName,
      mobile: cleanMobile,
      email: email || '',
      company: company || '',
      designation: designation || '',
      eventId: targetEventId,
      tableId: tableId || null,
      seatingInfo: seatingInfo || '',
      status: status || 'registered',
      customFields: customFields || {},
      isVerified: true,
    });

    await logAudit(req.admin, 'CREATE_GUEST', 'Guest', guest._id, `Added guest ${guest.fullName}`, req.ip);
    const populated = await Guest.findById(guest._id).populate('tableId', 'tableNumber blockOrHall').populate('eventId', 'name');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

exports.updateGuest = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.mobile) {
      updates.mobile = normalizeMobile(updates.mobile);
    }

    if (updates.tableId) {
      const table = await Table.findById(updates.tableId);
      if (!table) return res.status(404).json({ success: false, message: 'Table not found' });
      const count = await Guest.countDocuments({ tableId: updates.tableId, _id: { $ne: req.params.id } });
      if (count >= table.capacity) {
        return res.status(400).json({ success: false, message: `Table ${table.tableNumber} is at full capacity` });
      }
    }

    const guest = await Guest.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .populate('tableId', 'tableNumber blockOrHall')
      .populate('eventId', 'name');

    if (!guest) {
      return res.status(404).json({ success: false, message: 'Guest not found' });
    }

    await logAudit(req.admin, 'UPDATE_GUEST', 'Guest', guest._id, `Updated guest ${guest.fullName}`, req.ip);
    res.json({ success: true, data: guest });
  } catch (error) {
    next(error);
  }
};

exports.deleteGuest = async (req, res, next) => {
  try {
    const guest = await Guest.findByIdAndDelete(req.params.id);
    if (!guest) {
      return res.status(404).json({ success: false, message: 'Guest not found' });
    }
    await logAudit(req.admin, 'DELETE_GUEST', 'Guest', guest._id, `Deleted guest ${guest.fullName}`, req.ip);
    res.json({ success: true, message: 'Guest deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.previewImport = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an Excel or CSV file' });
    }
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
    const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
    res.json({ success: true, headers, rows, totalRows: rows.length });
  } catch (error) {
    next(error);
  }
};

exports.importGuests = async (req, res, next) => {
  try {
    const defaultEvent = await Event.findOne({ isDefault: true }) || (await Event.findOne());
    if (!defaultEvent) {
      return res.status(400).json({ success: false, message: 'Please create an event before importing guests' });
    }

    let rows = [];
    if (Array.isArray(req.body.guests)) {
      rows = req.body.guests;
    } else if (req.file) {
      const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
    } else {
      return res.status(400).json({ success: false, message: 'No guest data or file provided' });
    }

    let imported = 0;
    let skipped = 0;

    for (const row of rows) {
      const fullName = row.fullName || row.Name || row['Full Name'] || row.name;
      const rawMobile = row.mobile || row.Mobile || row['Mobile Number'] || row.phone || row.Phone;
      const cleanMobile = normalizeMobile(rawMobile);

      if (!fullName || !cleanMobile || cleanMobile.length < 10) {
        skipped++;
        continue;
      }

      const customGuestId = row.guestId ? String(row.guestId).trim() : generateGuestId();
      if (row.guestId) {
        const exists = await Guest.findOne({ guestId: customGuestId });
        if (exists) {
          skipped++;
          continue;
        }
      }

      await Guest.create({
        guestId: customGuestId || generateGuestId(),
        fullName: String(fullName).trim(),
        mobile: cleanMobile,
        email: String(row.email || row.Email || '').trim().toLowerCase(),
        company: String(row.company || row.Company || '').trim(),
        designation: String(row.designation || row.Designation || '').trim(),
        eventId: defaultEvent._id,
        seatingInfo: String(row.seatingInfo || row.Seating || '').trim(),
        customFields: row.customFields || {},
        isVerified: true,
      });
      imported++;
    }

    await logAudit(req.admin, 'IMPORT_GUESTS', 'Guest', '', `Imported ${imported} guests, skipped ${skipped}`, req.ip);
    res.json({
      success: true,
      message: `Import complete: ${imported} added, ${skipped} skipped (invalid or duplicate).`,
      imported,
      skipped,
    });
  } catch (error) {
    next(error);
  }
};

exports.exportGuests = async (req, res, next) => {
  try {
    const guests = await Guest.find()
      .populate('tableId', 'tableNumber blockOrHall')
      .populate('eventId', 'name')
      .sort({ createdAt: -1 });

    const data = guests.map((g) => ({
      'Guest ID': g.guestId,
      'Full Name': g.fullName,
      'Mobile': g.mobile,
      'Email': g.email || '',
      'Company': g.company || '',
      'Designation': g.designation || '',
      'Event': g.eventId?.name || '',
      'Table': g.tableId ? `${g.tableId.tableNumber} (${g.tableId.blockOrHall})` : 'Unassigned',
      'Seating Info': g.seatingInfo || '',
      'Status': g.status,
      'Registered At': g.registeredAt ? new Date(g.registeredAt).toISOString() : '',
    }));

    const ws = xlsx.utils.json_to_sheet(data);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, 'Guests');

    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="guests-report.xlsx"');
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};
