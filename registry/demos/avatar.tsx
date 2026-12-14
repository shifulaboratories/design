import { Avatar, AvatarStack } from "@/components/ui/avatar";

export default function AvatarDemo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex items-center gap-3">
        <Avatar name="Ada Park" size={24} />
        <Avatar name="Sam Dhillon" />
        <Avatar name="Rosa Romero" size={40} />
        <Avatar name="Kenji Tran" size={48} />
      </div>
      <AvatarStack names={["Ada Park", "Sam Dhillon", "Rosa Romero", "Kenji Tran", "Lee Okafor", "Mia Shah"]} />
    </div>
  );
}
