import React, {
  createContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
  useContext,
} from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../config/config";
import {
  salvarTokens,
  obterAccessToken,
  obterRefreshToken,
  limparTokens,
} from "../utils/tokenStorage";

const USER_KEY = "@MyApp:user";
const LEGACY_TOKEN_KEY = "@MyApp:token";

type User = {
  id: string;
  name: string;
  email: string;
  telefone?: string;
  cpf?: string;
  foto_url?: string | null;
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: Partial<User>) => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
};

export const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loading: true,
  signIn: async () => {},
  signOut: async () => {},
  updateUser: async () => {},
  authFetch: async (input, init) => fetch(input, init),
});

type AuthProviderProps = {
  children: ReactNode;
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Garante que múltiplas requisições 401 simultâneas compartilhem um único /refresh
  const refreshPromiseRef = useRef<Promise<string | null | boolean> | null>(
    null
  );

  // Web usa cookies HttpOnly automáticos; Mobile envia Bearer token salvo no expo-secure-store
  const isWeb = Platform.OS === "web";

  const signOut = useCallback(async () => {
    try {
      await fetch(`${API_URL}/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Mesmo se o servidor estiver offline, limpa a sessão local
    }

    setUser(null);
    setToken(null);
    await AsyncStorage.removeItem(USER_KEY);
    await AsyncStorage.removeItem(LEGACY_TOKEN_KEY);
    await limparTokens();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // Recebe e grava os cookies HttpOnly na Web
        body: JSON.stringify({ email, senha: password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Falha no login");
      }

      const accessToken: string | undefined = data.accessToken || data.token;
      const refreshToken: string | undefined = data.refreshToken;

      if (!isWeb && (!accessToken || !refreshToken)) {
        throw new Error("Tokens de autenticação não retornados pelo servidor.");
      }

      const userData: User = {
        id: String(data.id),
        name: data.nome,
        email: data.email || "",
        telefone: data.telefone || undefined,
        cpf: data.cpf || undefined,
        foto_url: data.foto_url || null,
      };

      setUser(userData);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));
      await AsyncStorage.removeItem(LEGACY_TOKEN_KEY);

      if (!isWeb && accessToken && refreshToken) {
        setToken(accessToken);
        await salvarTokens(accessToken, refreshToken);
      } else {
        setToken(null);
      }
    } catch (error) {
      console.error("Erro ao fazer login:", error);
      throw error;
    }
  };

  const updateUser = async (updatedFields: Partial<User>) => {
    if (!user) return;
    const updatedUser = { ...user, ...updatedFields };
    setUser(updatedUser);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
  };

  const renovarSessao = useCallback(async (): Promise<string | boolean> => {
    if (refreshPromiseRef.current) {
      const result = await refreshPromiseRef.current;
      return result ?? false;
    }

    const promise = (async (): Promise<string | boolean> => {
      try {
        const storedRefresh = isWeb ? null : await obterRefreshToken();
        if (!isWeb && !storedRefresh) return false;

        const refreshRes = await fetch(`${API_URL}/refresh`, {
          method: "POST",
          headers: isWeb ? undefined : { "Content-Type": "application/json" },
          credentials: "include",
          body: isWeb
            ? undefined
            : JSON.stringify({ refreshToken: storedRefresh }),
        });

        if (!refreshRes.ok) return false;

        if (!isWeb) {
          const data = await refreshRes.json();
          const newAccess: string | undefined = data.accessToken || data.token;
          const newRefresh: string | undefined = data.refreshToken;
          if (!newAccess || !newRefresh) return false;

          await salvarTokens(newAccess, newRefresh);
          setToken(newAccess);
          return newAccess;
        }

        return true;
      } catch {
        return false;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    refreshPromiseRef.current = promise;
    return promise;
  }, [isWeb]);

  const authFetch = useCallback(
    async (
      input: RequestInfo | URL,
      init: RequestInit = {}
    ): Promise<Response> => {
      const headers = new Headers(init.headers);

      if (!isWeb) {
        const currentToken = token ?? (await obterAccessToken());
        if (currentToken && !headers.has("Authorization")) {
          headers.set("Authorization", `Bearer ${currentToken}`);
        }
      }

      let response = await fetch(input, {
        ...init,
        headers,
        credentials: "include",
      });

      if (response.status === 401) {
        const renovacao = await renovarSessao();

        if (renovacao) {
          if (!isWeb && typeof renovacao === "string") {
            headers.set("Authorization", `Bearer ${renovacao}`);
          }
          response = await fetch(input, {
            ...init,
            headers,
            credentials: "include",
          });
        } else {
          await signOut();
        }
      }

      return response;
    },
    [isWeb, token, renovarSessao, signOut]
  );

  useEffect(() => {
    const loadStorageData = async () => {
      try {
        // Remove chave antiga caso ainda exista no dispositivo/navegador
        await AsyncStorage.removeItem(LEGACY_TOKEN_KEY);

        const storedUser = await AsyncStorage.getItem(USER_KEY);

        if (isWeb) {
          if (storedUser) {
            setUser(JSON.parse(storedUser));
          }
        } else {
          const storedAccess = await obterAccessToken();
          const storedRefresh = await obterRefreshToken();

          if (storedUser && (storedAccess || storedRefresh)) {
            setUser(JSON.parse(storedUser));
            setToken(storedAccess);
          } else {
            await AsyncStorage.removeItem(USER_KEY);
            await limparTokens();
          }
        }
      } catch (error) {
        console.error("Erro ao carregar dados do armazenamento:", error);
      } finally {
        setLoading(false);
      }
    };

    loadStorageData();
  }, [isWeb]);

  return (
    <AuthContext.Provider
      value={{ user, token, loading, signIn, signOut, updateUser, authFetch }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  }
  return context;
};