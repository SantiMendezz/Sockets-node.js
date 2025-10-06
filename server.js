//Importacion de paquetes
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';

// Inicializacion del servidor
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

// Servir archivos estáticos del cliente
app.use(express.static('public'));

// Lista de usuarios conectados
let users = [];

// Manejador conexiones de usuarios
io.on('connection', (socket) => {
  console.log(`Usuario conectado: ${socket.id}`);

  // Evento de nuevo usuario
  socket.on('join', (username) => {
    users.push({ id: socket.id, name: username }); // Agrega nuevo usuario a la lista
    io.emit('updateUsers', users.map(u => u.name));
    io.emit('message', { user: 'Servidor', text: `${username} se unió al chat` });
  });

  // Evento de mensaje
  socket.on('message', (msg) => {
    const user = users.find(u => u.id === socket.id); //Busca al usuario

    if (!user) return; //Finaliza ejecucion si no lo encuentra

    // Comandos especiales
    if (msg === '/listar') {
      socket.emit('message', { user: 'Servidor', text: `Usuarios conectados: ${users.map(u => u.name).join(', ')}` });
      return;
    }

    if (msg === '/quitar') {
      // En lugar de desconectar directo, emitimos un evento 'quit'
      socket.emit('quit');
      return;
    }

    // Mensaje normal
    io.emit('message', { user: user.name, text: msg });
  });

  // Evento personalizado para quitar usuario
  socket.on('quit', () => {
    const user = users.find(u => u.id === socket.id);
    if (user) {
      users = users.filter(u => u.id !== socket.id);
      io.emit('updateUsers', users.map(u => u.name));
      io.emit('message', { user: 'Servidor', text: `${user.name} se desconectó` });
      console.log(`Usuario desconectado: ${user.name}`);
      socket.disconnect(true); // desconecta después de limpiar
    }
  });

  // Desconexión
  socket.on('disconnect', () => {
    const user = users.find(u => u.id === socket.id);
    if (user) {
      users = users.filter(u => u.id !== socket.id);
      io.emit('updateUsers', users.map(u => u.name));
      io.emit('message', { user: 'Servidor', text: `${user.name} se desconectó` });
      console.log(`Usuario desconectado: ${user.name}`);
    }
  });
});

// Iniciar servidor
httpServer.listen(3000, () => {
  console.log('Servidor escuchando en http://localhost:3000');
});