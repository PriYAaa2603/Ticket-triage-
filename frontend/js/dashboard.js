// Check if dashboard hasn't been initialized yet
if (!window.dashboardInitialized) {
    // DOM Elements
    const openTicketsEl = document.getElementById('openTickets');
    const inProgressTicketsEl = document.getElementById('inProgressTickets');
    const resolvedTicketsEl = document.getElementById('resolvedTickets');
    const ticketsListEl = document.getElementById('ticketsList');
    const newTicketBtn = document.getElementById('newTicketBtn');
    const newTicketModal = document.getElementById('newTicketModal');
    const cancelTicketBtn = document.getElementById('cancelTicketBtn');
    const closeModalBtn = document.querySelector('.close');
    const ticketForm = document.getElementById('ticketForm');

    // API base URL - use window object to make it globally accessible
    window.API_BASE_URL = 'http://localhost:5000/api';

    // Authentication token
    let authToken = localStorage.getItem('token');

    // Initialize the dashboard
    function initDashboard() {
        updateTicketCounts();
        setupEventListeners();
        
        // Fetch tickets from the API
        fetchTickets();
    }

    // Set up event listeners
    function setupEventListeners() {
        // New ticket button
        if (newTicketBtn) {
            newTicketBtn.addEventListener('click', () => {
                newTicketModal.style.display = 'block';
            });
        }

        // Close modal buttons
        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                newTicketModal.style.display = 'none';
            });
        }

        if (cancelTicketBtn) {
            cancelTicketBtn.addEventListener('click', () => {
                newTicketModal.style.display = 'none';
                ticketForm.reset();
            });
        }

        // Close modal when clicking outside the modal content
        window.addEventListener('click', (e) => {
            if (e.target === newTicketModal) {
                newTicketModal.style.display = 'none';
                ticketForm.reset();
            }
        });

        // Handle form submission
        if (ticketForm) {
            ticketForm.addEventListener('submit', handleCreateTicket);
        }
    }

    // Fetch tickets from the API
    async function fetchTickets() {
        try {
            const response = await fetch(`${window.API_BASE_URL}/tickets`, {
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch tickets');
            }

            const data = await response.json();
            updateTicketCounts(data.tickets);
            displayTickets(data.tickets);
        } catch (error) {
            console.error('Error fetching tickets:', error);
            showNotification('Failed to load tickets. Please try again later.', 'error');
        }
    }

    // Handle ticket creation
    async function handleCreateTicket(e) {
        e.preventDefault();
        
        const formData = new FormData(ticketForm);
        const ticketData = {
            title: formData.get('title'),
            description: formData.get('description'),
            category: formData.get('category'),
            priority: formData.get('priority'),
            dueDate: formData.get('dueDate') || undefined
        };

        try {
            const response = await fetch(`${window.API_BASE_URL}/tickets`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(ticketData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to create ticket');
            }

            const newTicket = await response.json();
            
            // Close the modal and reset the form
            newTicketModal.style.display = 'none';
            ticketForm.reset();
            
            // Show success message
            showNotification('Ticket created successfully!', 'success');
            
            // Refresh the tickets list
            fetchTickets();
        } catch (error) {
            console.error('Error creating ticket:', error);
            showNotification(error.message || 'Failed to create ticket', 'error');
        }
    }

    // Update ticket counts
    function updateTicketCounts(tickets = []) {
        if (!openTicketsEl || !inProgressTicketsEl || !resolvedTicketsEl) return;
        
        const openCount = tickets.filter(ticket => ticket.status === 'Open').length;
        const inProgressCount = tickets.filter(ticket => ticket.status === 'In Progress').length;
        const resolvedCount = tickets.filter(ticket => ticket.status === 'Resolved').length;
        
        openTicketsEl.textContent = openCount;
        inProgressTicketsEl.textContent = inProgressCount;
        resolvedTicketsEl.textContent = resolvedCount;
    }

    // Display tickets in the list
    function displayTickets(tickets = []) {
        if (!ticketsListEl) return;
        
        // Clear existing content
        ticketsListEl.innerHTML = '';
        
        if (tickets.length === 0) {
            ticketsListEl.innerHTML = '<p class="no-tickets">No tickets found. Create your first ticket!</p>';
            return;
        }
        
        // Sort tickets by creation date (newest first)
        const sortedTickets = [...tickets].sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );
        
        // Create and append ticket elements
        sortedTickets.slice(0, 5).forEach(ticket => {
            const ticketEl = createTicketElement(ticket);
            ticketsListEl.appendChild(ticketEl);
        });
    }

    // Create a ticket element
    function createTicketElement(ticket) {
        const ticketEl = document.createElement('div');
        ticketEl.className = `ticket-item`;
        
        // Add status class
        const statusClass = ticket.status.toLowerCase().replace(' ', '-');
        ticketEl.classList.add(`ticket-${statusClass}`);
        
        // Format dates
        const createdAt = new Date(ticket.createdAt).toLocaleDateString();
        const dueDate = ticket.dueDate ? new Date(ticket.dueDate).toLocaleDateString() : 'Not set';
        
        ticketEl.innerHTML = `
            <div class="ticket-header">
                <span class="ticket-id">#${ticket._id.slice(-6)}</span>
                <span class="ticket-priority priority-${ticket.priority.toLowerCase()}">${ticket.priority}</span>
                <span class="ticket-status">${ticket.status}</span>
            </div>
            <h4 class="ticket-title">${ticket.title}</h4>
            <p class="ticket-description">${ticket.description.substring(0, 100)}${ticket.description.length > 100 ? '...' : ''}</p>
            <div class="ticket-footer">
                <div class="ticket-meta">
                    <span class="ticket-category">${ticket.category}</span>
                    <span class="ticket-date">Created: ${createdAt}</span>
                    ${ticket.dueDate ? `<span class="ticket-due">Due: ${dueDate}</span>` : ''}
                </div>
                <button class="btn btn-small btn-outline view-ticket" data-id="${ticket._id}">View Details</button>
            </div>
        `;
        
        // Add click event to view ticket details
        const viewBtn = ticketEl.querySelector('.view-ticket');
        if (viewBtn) {
            viewBtn.addEventListener('click', () => {
                // In a real app, you would navigate to a ticket details page
                alert(`Viewing ticket: ${ticket._id}`);
            });
        }
        
        return ticketEl;
    }

    // Show notification
    function showNotification(message, type = 'info') {
        // In a real app, you might use a more sophisticated notification system
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Remove notification after 5 seconds
        setTimeout(() => {
            notification.classList.add('fade-out');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 5000);
    }

    // Add some basic notification styles
    const style = document.createElement('style');
    style.textContent = `
        .notification {
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 15px 25px;
            border-radius: 4px;
            color: white;
            z-index: 1000;
            animation: slideIn 0.3s ease-out;
        }
        
        .notification-success {
            background-color: #4CAF50;
        }
        
        .notification-error {
            background-color: #F44336;
        }
        
        .notification-info {
            background-color: #2196F3;
        }
        
        .fade-out {
            animation: fadeOut 0.3s ease-in forwards;
        }
        
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        
        @keyframes fadeOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);

    // Mark as initialized
    window.dashboardInitialized = true;
    
    // Initialize the dashboard when the DOM is fully loaded
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDashboard);
    } else {
        initDashboard();
    }
}
