import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Modal } from 'react-native';
import { SunFlowerLoading } from '../components/common/SunFlowerLoading';

interface LoadingContextType {
  isLoading: boolean;
  setIsLoading: (loading: boolean, minDelay?: number) => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export const LoadingProvider = ({ children, disabled = false }: { children: ReactNode, disabled?: boolean }) => {
  const [isLoading, setIsLoadingState] = useState(false);
  const loadingStartTime = React.useRef<number>(0);
  const currentMinDelay = React.useRef<number>(5000);

  const setIsLoading = React.useCallback((loading: boolean, minDelay: number = 5000) => {
    if (loading) {
      loadingStartTime.current = Date.now();
      currentMinDelay.current = minDelay;
      setIsLoadingState(true);
    } else {
      const elapsed = Date.now() - loadingStartTime.current;
      const remaining = Math.max(0, currentMinDelay.current - elapsed);
      
      if (remaining > 0) {
        setTimeout(() => {
          setIsLoadingState(false);
        }, remaining);
      } else {
        setIsLoadingState(false);
      }
    }
  }, []);

  return (
    <LoadingContext.Provider value={{ isLoading, setIsLoading }}>
      {children}
      {/* Dùng Modal để loading luôn nằm trên mọi Modal khác trên Android */}
      <Modal
        visible={isLoading && !disabled}
        transparent
        animationType="none"
        statusBarTranslucent
      >
        <SunFlowerLoading fullScreen={true} />
      </Modal>
    </LoadingContext.Provider>
  );
};

export const useLoading = () => {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return context;
};
