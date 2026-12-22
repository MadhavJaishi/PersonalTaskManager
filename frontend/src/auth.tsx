import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';
import { api } from './api-config/api';

interface AuthContextType {
    isLoggedIn: boolean;
    login: () => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
    isLoggedIn: false,
    login: () => { },
    logout: () => { },
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
        return !!localStorage.getItem('checkToken') || !!localStorage.getItem('user');
    });

    useEffect(() => {
        const verifyAuth = async () => {
            try {
                const response = await api.get('/auth/me');
                if (response.data?.user) {
                    localStorage.setItem('user', JSON.stringify(response.data.user));
                    localStorage.setItem('checkToken', 'true');
                    setIsLoggedIn(true);
                } else {
                    localStorage.removeItem('checkToken');
                    localStorage.removeItem('user');
                    setIsLoggedIn(false);
                }
            } catch (err) {
                if (axios.isAxiosError(err) && err.response?.status === 401) {
                    localStorage.removeItem('checkToken');
                    localStorage.removeItem('user');
                    setIsLoggedIn(false);
                } else if (!localStorage.getItem('user')) {
                    setIsLoggedIn(false);
                }
            }
        };
        verifyAuth();
    }, []);

    const login = () => {
        localStorage.setItem('checkToken', 'true');
        setIsLoggedIn(true);
    };

    const logout = async () => {
        try {
            await api.post('/auth/logout');
        } catch {
            // ignore network logout errors
        }
        localStorage.removeItem('checkToken');
        localStorage.removeItem('user');
        setIsLoggedIn(false);
    };

    return (
        <AuthContext.Provider value={{ isLoggedIn, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
