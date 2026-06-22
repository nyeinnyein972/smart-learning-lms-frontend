import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import { addRealtimeNotification, fetchNotifications } from '../features/notification/notificationSlice';

const NotificationHandler = () => {
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);

  useEffect(() => {

    if (!user || !user.id) return;

    dispatch(fetchNotifications(user.id));

    const socket = new SockJS('http://localhost:8080/ws');
    const stompClient = Stomp.over(socket);

    stompClient.debug = null;

    stompClient.connect({}, () => {
      stompClient.subscribe(`/user/${user.id}/topic/notifications`, (message) => {
        if (message.body) {
          const newNotification = JSON.parse(message.body);

          dispatch(addRealtimeNotification(newNotification));

          try {
            const audio = new Audio('/sounds/bell.mp3');
            audio.play();
          } catch (audioError) {
            console.log("Audio play blocked by browser rules till user interacts.");
          }
        }
      });
    }, (error) => {
      console.error('WebSocket Connection Error, retrying in 5 seconds...', error);
    });

    return () => {
      if (stompClient && stompClient.connected) {
        stompClient.disconnect(() => {
          console.log('WebSocket Disconnected successfully.');
        });
      }
    };
  }, [user, dispatch]);

  return null;
};

export default NotificationHandler;