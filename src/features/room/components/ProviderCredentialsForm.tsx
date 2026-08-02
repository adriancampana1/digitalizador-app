import { useCallback, useState } from 'react';

import { View } from 'react-native';

import { Eye, EyeOff } from 'lucide-react-native';

import { AppInput } from '@/components/base/AppInput';

import type { ProviderField } from '../types';

type ProviderCredentialsFormProps = {
  fields: ProviderField[];
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
};

/**
 * Renderiza exatamente os campos que o backend declarou para o provider.
 * Nenhum campo é conhecido por nome aqui.
 */
export const ProviderCredentialsForm = ({
  fields,
  values,
  onChange,
}: ProviderCredentialsFormProps) => {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const toggleReveal = useCallback(
    (name: string) =>
      setRevealed(current => ({ ...current, [name]: !current[name] })),
    []
  );

  return (
    <View className="gap-md">
      {fields.map(field => {
        const isRevealed = !!revealed[field.name];

        return (
          <AppInput
            key={field.name}
            label={field.label}
            isRequired={field.required}
            value={values[field.name] ?? ''}
            onChangeText={text => onChange(field.name, text)}
            secureTextEntry={field.secret && !isRevealed}
            rightIcon={field.secret ? (isRevealed ? EyeOff : Eye) : undefined}
            onRightIconPress={
              field.secret ? () => toggleReveal(field.name) : undefined
            }
            autoCapitalize="none"
            autoCorrect={false}
          />
        );
      })}
    </View>
  );
};
