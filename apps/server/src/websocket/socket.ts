import { Server } from 'socket.io';

export function setupWebSocket(io: Server) {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('join_table', ({ tableId, sessionId }) => {
      socket.join(`table:${tableId}`);
      socket.data.tableId = tableId;
      socket.data.sessionId = sessionId;
      console.log(`Socket ${socket.id} joined table:${tableId}`);
    });

    socket.on('join_kitchen', ({ restaurantId, token }) => {
      // Could verify token here
      socket.join(`kitchen:${restaurantId}`);
      socket.data.restaurantId = restaurantId;
      console.log(`Socket ${socket.id} joined kitchen:${restaurantId}`);
    });

    socket.on('join_restaurant', ({ restaurantId }) => {
      socket.join(`resto:${restaurantId}`);
      socket.data.restaurantId = restaurantId;
    });

    socket.on('request_assistance', ({ tableId, type }) => {
      const restaurantId = socket.data.restaurantId;
      if (restaurantId) {
        io.to(`kitchen:${restaurantId}`).emit('assistance_requested', {
          tableId,
          type: type || 'general',
          time: new Date().toISOString(),
        });
      }
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });
}
