import React, { createContext, useContext, useState } from 'react';
import { CustomSuccessModal } from '../components/CustomSuccessModal';

export interface AlertContextProps {
  showAlert: (title: string, message: string, type?: 'success' | 'error' | 'info', onConfirm?: () => void) => void;
}

export const AlertContext = createContext<AlertContextProps>({
  showAlert: () => {},
});

export const useAlert = () => useContext(AlertContext);

export const AlertProvider = ({ children }: { children: React.ReactNode }) => {
  const [config, setConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
    onConfirm: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'success',
    onConfirm: () => {},
  });

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info' = 'success', onConfirm?: () => void) => {
    // Tẩy xóa emoji tên lửa nếu có
    const cleanMessage = message.replace(/🚀\s*/g, '');
    const cleanTitle = title.replace(/🚀\s*/g, '');

    setConfig({
      visible: true,
      title: cleanTitle,
      message: cleanMessage,
      type,
      onConfirm: onConfirm || (() => {}),
    });
  };

const handleConfirm = () => {
  setConfig(prev => ({ ...prev, visible: false }));
    setTimeout(() => {
    if (config.onConfirm) {
      config.onConfirm();
    }
  },200); 
};

  return (
    <AlertContext.Provider value={{ showAlert }}>
      
      {children}
      <CustomSuccessModal 
        visible={config.visible}
        title={config.title}
        message={config.message}
        type={config.type}
        onConfirm={handleConfirm}
      />
    </AlertContext.Provider>
  );
};
