import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { iniciarSesion } from '@/services/auth';

const colors = Colors.light;

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [cargando, setCargando] = useState(false);

  const [errores, setErrores] = useState({
    email: '',
    password: '',
  });

  const [errorGeneral, setErrorGeneral] = useState('');

  const validarFormulario = () => {
    const nuevosErrores = {
      email: '',
      password: '',
    };

    const correo = email.trim();

    if (!correo) {
      nuevosErrores.email = 'Ingresa tu correo electrónico.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      nuevosErrores.email = 'Ingresa un correo electrónico válido.';
    }

    if (!password.trim()) {
      nuevosErrores.password = 'Ingresa tu contraseña.';
    }

    setErrores(nuevosErrores);

    return !nuevosErrores.email && !nuevosErrores.password;
  };

  const handleLogin = async () => {
    setErrorGeneral('');

    if (!validarFormulario()) {
      return;
    }

    try {
      setCargando(true);

      await iniciarSesion({
        email: email.trim().toLowerCase(),
        password,
      });

      router.replace('/(tabs)');
    } catch (error) {
      setErrorGeneral(
        error instanceof Error
          ? error.message
          : 'No se pudo iniciar sesión. Inténtalo nuevamente.'
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoContainer}>
            <Image
              source={require('@/assets/branding/logo-app.png')}
              style={styles.appLogo}
              contentFit="contain"
            />

            <Text style={styles.logo}>UnivAgenda</Text>

            <Text style={styles.subtitle}>
              Organiza tu vida universitaria.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.title}>¡Bienvenido!</Text>
            <Text style={styles.description}>
              Inicia sesión para continuar.
            </Text>

            <Text style={styles.label}>Correo electrónico</Text>

            <TextInput
              style={[
                styles.input,
                errores.email ? styles.inputError : null,
              ]}
              placeholder="ejemplo@universidad.cl"
              placeholderTextColor={colors.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={(texto) => {
                setEmail(texto);
                setErrores((actuales) => ({
                  ...actuales,
                  email: '',
                }));
                setErrorGeneral('');
              }}
              accessibilityLabel="Correo electrónico"
              editable={!cargando}
            />

            {errores.email ? (
              <Text style={styles.errorText}>{errores.email}</Text>
            ) : null}

            <Text style={styles.label}>Contraseña</Text>

            <View
              style={[
                styles.passwordContainer,
                errores.password ? styles.inputError : null,
              ]}
            >
              <TextInput
                style={styles.passwordInput}
                placeholder="Ingresa tu contraseña"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(texto) => {
                  setPassword(texto);
                  setErrores((actuales) => ({
                    ...actuales,
                    password: '',
                  }));
                  setErrorGeneral('');
                }}
                accessibilityLabel="Contraseña"
                editable={!cargando}
              />

              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeButton}
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                }
              >
                <Text style={styles.eyeText}>
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </Text>
              </Pressable>
            </View>

            {errores.password ? (
              <Text style={styles.errorText}>{errores.password}</Text>
            ) : null}

            {errorGeneral ? (
              <Text style={styles.generalError}>
                {errorGeneral}
              </Text>
            ) : null}

            <Pressable
              style={[
                styles.primaryButton,
                cargando ? styles.buttonDisabled : null,
              ]}
              onPress={handleLogin}
              disabled={cargando}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>
                {cargando ? 'Iniciando sesión...' : 'Iniciar sesión'}
              </Text>
            </Pressable>

            <View style={styles.registerContainer}>
              <Text style={styles.registerText}>
                ¿No tienes una cuenta?
              </Text>

              <Pressable
                onPress={() => router.push('/registro')}
                disabled={cargando}
              >
                <Text style={styles.registerLink}> Regístrate</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  appLogo: {
    width: 64,
    height: 64,
    marginBottom: 8,
  },
  logo: {
    fontFamily: 'FredokaBold',
    fontSize: 32,
    color: colors.primary,
  },
  subtitle: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  form: {
    width: '100%',
  },
  title: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 26,
    color: colors.text,
  },
  description: {
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 6,
    marginBottom: 28,
  },
  label: {
    fontFamily: 'FredokaMedium',
    fontSize: 15,
    color: colors.text,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.backgroundElement,
    paddingHorizontal: 16,
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.text,
  },
  inputError: {
    borderColor: '#DC2626',
    borderWidth: 1.5,
  },
  errorText: {
    fontFamily: 'Fredoka',
    fontSize: 12,
    color: '#DC2626',
    marginTop: 5,
  },
  generalError: {
    fontFamily: 'Fredoka',
    fontSize: 13,
    color: '#DC2626',
    marginTop: 16,
    textAlign: 'center',
  },
  passwordContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.backgroundElement,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 16,
    fontFamily: 'Fredoka',
    fontSize: 15,
    color: colors.text,
  },
  eyeButton: {
    minWidth: 64,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  eyeText: {
    fontFamily: 'FredokaMedium',
    fontSize: 13,
    color: colors.primary,
  },
  primaryButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 24,
  },
  registerText: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
  },
  registerLink: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 14,
    color: colors.primary,
  },
});
