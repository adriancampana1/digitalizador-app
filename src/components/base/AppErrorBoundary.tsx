import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

import { Pressable, ScrollView, Text, View } from 'react-native';

type Props = {
  children: ReactNode;
};

type State = {
  error: Error | null;
  componentStack: string | null;
};

/**
 * Captura erros de render da árvore inteira.
 *
 * Sem isto um erro de contexto (navigator fora do `NavigationContainer`,
 * provider ausente) chega como tela vermelha em dev e tela branca em produção,
 * e a informação que realmente identifica o culpado — a component stack — se
 * perde. Aqui ela é logada e exibida.
 */
export class AppErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, componentStack: null };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // `console.log` de propósito: `console.error` abre uma segunda tela do
    // LogBox por cima desta, e é justamente a stack que a gente precisa ler.
    /* eslint-disable no-console -- reportar o crash é a razão de existir daqui */
    console.log('[AppErrorBoundary]', error.message);
    console.log('[AppErrorBoundary] component stack:', info.componentStack);
    console.log('[AppErrorBoundary] js stack:', error.stack);
    /* eslint-enable no-console */

    this.setState({ componentStack: info.componentStack ?? null });
  }

  private handleReset = () =>
    this.setState({ error: null, componentStack: null });

  override render() {
    const { error, componentStack } = this.state;

    if (!error) return this.props.children;

    return (
      <View className="flex-1 bg-background-light px-6 pt-16 pb-6 gap-4">
        <Text className="text-xl font-bold text-typography-900">
          Algo quebrou
        </Text>

        <Text className="text-sm text-typography-700">{error.message}</Text>

        {/*
          Component stack e JS stack juntas: na nova arquitetura a component
          stack às vezes vem vazia, e aí a JS stack é o único indício de quem
          quebrou.
        */}
        <ScrollView className="flex-1 rounded-2xl bg-background-section p-3">
          <Text className="text-xs text-typography-600">
            {`COMPONENT STACK:\n${componentStack ?? '(vazia)'}\n\nJS STACK:\n${
              error.stack ?? '(vazia)'
            }`}
          </Text>
        </ScrollView>

        <Pressable
          onPress={this.handleReset}
          accessibilityRole="button"
          className="rounded-2xl bg-primary-500 py-4 items-center active:opacity-70"
        >
          <Text className="text-base font-semibold text-white">
            Tentar de novo
          </Text>
        </Pressable>
      </View>
    );
  }
}
