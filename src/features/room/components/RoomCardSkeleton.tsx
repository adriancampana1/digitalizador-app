import { View } from 'react-native';

import { Skeleton } from '@/components/ui/skeleton';

export const RoomCardSkeleton = () => (
  <View className="flex-row items-center gap-3 rounded-2xl border border-typography-100 bg-background-card p-4">
    <View className="w-9 h-9 rounded-md overflow-hidden">
      <Skeleton />
    </View>

    <View className="flex-1 gap-2">
      <View className="h-3.5 w-[60%] rounded-md overflow-hidden">
        <Skeleton />
      </View>
      <View className="h-2.5 w-[45%] rounded-md overflow-hidden">
        <Skeleton />
      </View>
      <View className="h-2.5 w-[30%] rounded-md overflow-hidden">
        <Skeleton />
      </View>
    </View>
  </View>
);
