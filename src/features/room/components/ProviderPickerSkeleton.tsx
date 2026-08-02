import { View } from 'react-native';

import { Skeleton } from '@/components/ui/skeleton';

const ProviderRowSkeleton = ({ isLast }: { isLast?: boolean }) => (
  <View
    className={`flex-row items-center gap-3 px-4 py-3.5 ${
      isLast ? '' : 'border-b border-typography-100'
    }`}
  >
    <View className="w-9 h-9 rounded-md overflow-hidden">
      <Skeleton />
    </View>

    <View className="flex-1 gap-2">
      <View className="h-3.5 w-[45%] rounded-md overflow-hidden">
        <Skeleton />
      </View>
      <View className="h-2.5 w-[65%] rounded-md overflow-hidden">
        <Skeleton />
      </View>
    </View>
  </View>
);

export const ProviderPickerSkeleton = () => (
  <View className="rounded-2xl border border-typography-100 bg-background-card overflow-hidden">
    <ProviderRowSkeleton />
    <ProviderRowSkeleton isLast />
  </View>
);
