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
import { registrarUsuario } from '@/services/auth';

const colors = Colors.light;

type ErroresFormulario = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export default function RegisterScreen() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [cargando, setCargando] = useState(false);

  const [errores, setErrores] = useState<ErroresFormulario>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [errorGeneral, setErrorGeneral] = useState('');

  const validarFormulario = () => {
    const nuevosErrores: ErroresFormulario = {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    };

    const nombre = name.trim();
    const correo = email.trim();

    if (!nombre) {
      nuevosErrores.name = 'Ingresa tu nombre completo.';
    } else if (nombre.length < 2) {
      nuevosErrores.name = 'El nombre debe tener al menos 2 caracteres.';
    } else if (nombre.length > 80) {
      nuevosErrores.name = 'El nombre no puede superar los 80 caracteres.';
    }

    if (!correo) {
      nuevosErrores.email = 'Ingresa tu correo electrónico.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      nuevosErrores.email = 'Ingresa un correo electrónico válido.';
    }

    if (!password) {
      nuevosErrores.password = 'Ingresa una contraseña.';
    } else if (password.length < 6) {
      nuevosErrores.password = 'Debe tener al menos 6 caracteres.';
    }

    if (!confirmPassword) {
      nuevosErrores.confirmPassword = 'Confirma tu contraseña.';
    } else if (password !== confirmPassword) {
      nuevosErrores.confirmPassword = 'Las contraseñas no coinciden.';
    }

    setErrores(nuevosErrores);

    return !Object.values(nuevosErrores).some(Boolean);
  };

  const handleRegister = async () => {
    setErrorGeneral('');

    if (!validarFormulario()) {
      return;
    }

    try {
      setCargando(true);

      await registrarUsuario({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      router.replace('/(tabs)');
    } catch (error) {
      setErrorGeneral(
        error instanceof Error
          ? error.message
          : 'No se pudo completar el registro. Inténtalo nuevamente.'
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
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityRole="button"
            disabled={cargando}
          >
            <Text style={styles.backText}>‹ Volver</Text>
          </Pressable>

          <View style={styles.header}>
            <Image
              source={require('@/assets/branding/logo-app.png')}
              style={styles.appLogo}
              contentFit="contain"
            />

            <Text style={styles.logo}>UnivAgenda</Text>

            <Text style={styles.title}>Crear cuenta</Text>

            <Text style={styles.subtitle}>
              Organiza tu vida universitaria desde hoy.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Nombre completo</Text>

            <TextInput
              style={[
                styles.input,
                errores.name ? styles.inputError : null,
              ]}
              placeholder="Ingresa tu nombre"
              placeholderTextColor={colors.textSecondary}
              value={name}
              onChangeText={(texto) => {
                setName(texto);
                setErrores((actuales) => ({
                  ...actuales,
                  name: '',
                }));
                setErrorGeneral('');
              }}
              autoCapitalize="words"
              accessibilityLabel="Nombre completo"
              editable={!cargando}
            />

            {errores.name ? (
              <Text style={styles.errorText}>{errores.name}</Text>
            ) : null}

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
                placeholder="Mínimo 6 caracteres"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(texto) => {
                  setPassword(texto);
                  setErrores((actuales) => ({
                    ...actuales,
                    password: '',
                    confirmPassword: '',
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
                disabled={cargando}
              >
                <Text style={styles.eyeText}>
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </Text>
              </Pressable>
            </View>

            {errores.password ? (
              <Text style={styles.errorText}>{errores.password}</Text>
            ) : null}

            <Text style={styles.label}>Confirmar contraseña</Text>

            <TextInput
              style={[
                styles.input,
                errores.confirmPassword ? styles.inputError : null,
              ]}
              placeholder="Repite tu contraseña"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry={!showPassword}
              value={confirmPassword}
              onChangeText={(texto) => {
                setConfirmPassword(texto);
                setErrores((actuales) => ({
                  ...actuales,
                  confirmPassword: '',
                }));
                setErrorGeneral('');
              }}
              accessibilityLabel="Confirmar contraseña"
              editable={!cargando}
            />

            {errores.confirmPassword ? (
              <Text style={styles.errorText}>
                {errores.confirmPassword}
              </Text>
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
              onPress={handleRegister}
              accessibilityRole="button"
              disabled={cargando}
            >
              <Text style={styles.primaryButtonText}>
                {cargando ? 'Creando cuenta...' : 'Crear cuenta'}
              </Text>
            </Pressable>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>¿Ya tienes una cuenta?</Text>

              <Pressable
                onPress={() => router.replace('/login')}
                disabled={cargando}
              >
                <Text style={styles.loginLink}> Inicia sesión</Text>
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
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  backButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingRight: 16,
  },
  backText: {
    fontFamily: 'FredokaMedium',
    fontSize: 16,
    color: colors.primary,
  },
  header: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 28,
  },
  appLogo: {
    width: 56,
    height: 56,
    marginBottom: 6,
  },
  logo: {
    fontFamily: 'FredokaBold',
    fontSize: 28,
    color: colors.primary,
    marginBottom: 16,
  },
  title: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 24,
    color: colors.text,
  },
  subtitle: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  label: {
    fontFamily: 'FredokaMedium',
    fontSize: 15,
    color: colors.text,
    marginBottom: 8,
    marginTop: 14,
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
    marginTop: 26,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    fontFamily: 'FredokaMedium',
    fontSize: 16,
    color: '#FFFFFF',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },
  loginText: {
    fontFamily: 'Fredoka',
    fontSize: 14,
    color: colors.textSecondary,
  },
  loginLink: {
    fontFamily: 'FredokaSemiBold',
    fontSize: 14,
    color: colors.primary,
  },
});
