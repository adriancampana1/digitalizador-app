import { Pressable, View } from 'react-native';

import { CloudCog } from 'lucide-react-native';

import { AppText } from '@/components/base/AppText';
import { colors } from '@/theme';

import type { ProviderMetadata } from '../types';

type ProviderPickerProps = {
  providers: ProviderMetadata[];
  selectedId: string | null;
  onSelect: (provider: ProviderMetadata) => void;
};

const RadioIndicator = ({ isSelected }: { isSelected: boolean }) => (
  <View
    className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
      isSelected ? 'border-primary-500' : 'border-typography-300'
    }`}
  >
    {isSelected && <View className="w-2.5 h-2.5 rounded-full bg-primary-500" />}
  </View>
);

/**
 * Lista segmentada de providers. O conteúdo vem inteiro de `GET /providers`:
 * nenhum provider é conhecido por nome aqui.
 */
export const ProviderPicker = ({
  providers,
  selectedId,
  onSelect,
}: ProviderPickerProps) => (
  <View
    accessibilityRole="radiogroup"
    className="rounded-2xl border border-typography-100 bg-background-card overflow-hidden"
  >
    {providers.map((provider, index) => {
      const isSelected = provider.id === selectedId;
      const isDisabled = !provider.available;
      const isLast = index === providers.length - 1;

      return (
        <Pressable
          key={provider.id}
          disabled={isDisabled}
          onPress={() => onSelect(provider)}
          accessibilityRole="radio"
          accessibilityLabel={provider.displayName}
          accessibilityState={{ selected: isSelected, disabled: isDisabled }}
          className={`flex-row items-center gap-3 px-4 py-3.5 ${
            isLast ? '' : 'border-b border-typography-100'
          } ${isSelected ? 'bg-primary-50' : ''} ${
            isDisabled ? 'opacity-40' : 'active:opacity-70'
          }`}
        >
          <View
            className={`w-9 h-9 rounded-md items-center justify-center ${
              isSelected ? 'bg-background-card' : 'bg-primary-50'
            }`}
          >
            <CloudCog size={18} color={colors.primary[500]} />
          </View>

          <View className="flex-1 gap-0.5">
            <AppText variant="bodySmall" bold color="default" numberOfLines={1}>
              {provider.displayName}
            </AppText>
            <AppText variant="caption" color="typography-600">
              {isDisabled
                ? 'Ainda não disponível'
                : provider.authMode === 'OAUTH'
                  ? 'Conexão por login na conta'
                  : 'Conexão por credenciais'}
            </AppText>
          </View>

          {isDisabled ? (
            <View className="rounded-xs bg-background-section px-2 py-0.5">
              <AppText variant="caption" color="typography-600">
                Em breve
              </AppText>
            </View>
          ) : (
            <RadioIndicator isSelected={isSelected} />
          )}
        </Pressable>
      );
    })}
  </View>
);
