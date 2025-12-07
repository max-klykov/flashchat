import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

export default function Message({ message }) {
  const isSystem = message.type === 'system';
  const isOwn = false; // Для MVP не делаем выделение своих сообщений

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
          isSystem
            ? 'bg-gray-100 text-gray-600 text-center italic'
            : isOwn
            ? 'bg-blue-600 text-white'
            : 'bg-white border border-gray-200 text-gray-800'
        }`}
      >
        {!isSystem && (
          <div className="font-medium text-sm mb-1">
            {message.username}
          </div>
        )}
        <div className="whitespace-pre-wrap break-words">{message.content}</div>
        <div className={`text-xs mt-2 ${isSystem ? 'text-gray-500' : isOwn ? 'text-blue-200' : 'text-gray-500'}`}>
          {format(new Date(message.timestamp), 'HH:mm', { locale: ru })}
        </div>
      </div>
    </div>
  );
}