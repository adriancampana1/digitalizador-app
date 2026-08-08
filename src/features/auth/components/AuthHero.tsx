import { Pressable, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppSpacer } from '@/components/base/AppSpacer';
import { AppText } from '@/components/base/AppText';
import { Logo } from '@/components/Logo';
import { ArrowLeftIcon, Icon } from '@/components/ui/icon';

type AuthHeroProps = {
  title: string;
  subtitle: string;
  showLogo?: boolean;
  onBack?: () => void;
  backLabel?: string;
  stepIndex?: number;
  stepCount?: number;
};

/**
 * Cabeçalho azul das telas de autenticação. A folha branca do formulário
 * sobe por cima dele com margem negativa, por isso o padding inferior extra.
 */
export const AuthHero = ({
  title,
  subtitle,
  showLogo = false,
  onBack,
  backLabel = 'Voltar',
  stepIndex,
  stepCount,
}: AuthHeroProps) => {
  const insets = useSafeAreaInsets();
  const hasSteps = stepIndex !== undefined && stepCount !== undefined;

  return (
    <View
      className="bg-primary-500 px-2xl pb-14"
      style={{ paddingTop: insets.top + 24 }}
    >
      {(onBack || hasSteps) && (
        <>
          <View className="flex-row items-center gap-sm">
            {onBack && (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel={backLabel}
                hitSlop={8}
                className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 items-center justify-center"
              >
                <Icon as={ArrowLeftIcon} size="md" className="text-white" />
              </Pressable>
            )}
            {hasSteps && (
              <AppText
                variant="caption"
                bold
                className="text-primary-100 tracking-widest uppercase"
              >
                {`Passo ${stepIndex} de ${stepCount}`}
              </AppText>
            )}
          </View>
          <AppSpacer size="lg" />
        </>
      )}

      {showLogo && (
        <>
          <View className="w-20 h-20 rounded-2xl bg-white items-center justify-center">
            <Logo size="md" />
          </View>
          <AppSpacer size="lg" />
        </>
      )}

      <AppText variant="h1" className="text-typography-0 leading-tight">
        {title}
      </AppText>
      <AppSpacer size="xs" />
      <AppText variant="body" className="text-primary-100 max-w-xs">
        {subtitle}
      </AppText>

      {hasSteps && (
        <>
          <AppSpacer size="lg" />
          <View
            className="flex-row gap-xs"
            accessibilityLabel={`Passo ${stepIndex} de ${stepCount}`}
          >
            {Array.from({ length: stepCount }, (_, index) => (
              <View
                key={index}
                className={`flex-1 h-1 rounded-full ${
                  index < stepIndex ? 'bg-white' : 'bg-white/25'
                }`}
              />
            ))}
          </View>
        </>
      )}
    </View>
  );
};
