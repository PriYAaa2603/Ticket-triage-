const express = require('express');
const router = express.Router();
const Ticket = require('../models/Ticket');
const { verifyToken } = require('../middleware/auth');

// Create a new ticket
router.post('/', verifyToken, async (req, res) => {
    try {
        const ticket = new Ticket({
            ...req.body,
            createdBy: req.user._id
        });
        await ticket.save();
        res.status(201).json(ticket);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Get all tickets (with optional filtering)
router.get('/', verifyToken, async (req, res) => {
    try {
        const match = {};
        const sort = {};

        // Filter by status if provided
        if (req.query.status) {
            match.status = req.query.status;
        }

        // Filter by priority if provided
        if (req.query.priority) {
            match.priority = req.query.priority;
        }

        // Sort by field if provided
        if (req.query.sortBy) {
            const parts = req.query.sortBy.split(':');
            sort[parts[0]] = parts[1] === 'desc' ? -1 : 1;
        }

        // Get tickets with pagination
        const limit = parseInt(req.query.limit) || 10;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;

        const tickets = await Ticket.find(match)
            .sort(sort)
            .limit(limit)
            .skip(skip)
            .populate('createdBy', 'name email')
            .populate('assignedTo', 'name email');

        const total = await Ticket.countDocuments(match);
        
        res.json({
            tickets,
            total,
            page,
            pages: Math.ceil(total / limit)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get a single ticket by ID
router.get('/:id', verifyToken, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id)
            .populate('createdBy', 'name email')
            .populate('assignedTo', 'name email')
            .populate('comments.createdBy', 'name email');
            
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }
        
        res.json(ticket);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Update a ticket
router.patch('/:id', verifyToken, async (req, res) => {
    const updates = Object.keys(req.body);
    const allowedUpdates = ['title', 'description', 'status', 'priority', 'assignedTo', 'dueDate', 'category'];
    const isValidOperation = updates.every(update => allowedUpdates.includes(update));

    if (!isValidOperation) {
        return res.status(400).json({ message: 'Invalid updates!' });
    }

    try {
        const ticket = await Ticket.findById(req.params.id);
        
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        // Only allow the creator or admin to update
        if (ticket.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to update this ticket' });
        }

        updates.forEach(update => ticket[update] = req.body[update]);
        await ticket.save();
        
        res.json(ticket);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Add a comment to a ticket
router.post('/:id/comments', verifyToken, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id);
        
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        const comment = {
            text: req.body.text,
            createdBy: req.user._id
        };

        ticket.comments.unshift(comment);
        await ticket.save();
        
        // Populate the createdBy field in the response
        await ticket.populate('comments.createdBy', 'name email');
        
        res.status(201).json(ticket.comments[0]);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Delete a ticket
router.delete('/:id', verifyToken, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id);
        
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        // Only allow the creator or admin to delete
        if (ticket.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to delete this ticket' });
        }

        await ticket.remove();
        res.json({ message: 'Ticket deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
