import { ArrowClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowClockwise';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowCounterClockwise';
import { ArrowsCounterClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowsCounterClockwise';
import { ArrowsDownUpIcon } from '@phosphor-icons/react/dist/ssr/ArrowsDownUp';
import { ArrowsOutIcon } from '@phosphor-icons/react/dist/ssr/ArrowsOut';
import { ArrowSquareOutIcon } from '@phosphor-icons/react/dist/ssr/ArrowSquareOut';
import { BinaryIcon } from '@phosphor-icons/react/dist/ssr/Binary';
import { BookOpenIcon } from '@phosphor-icons/react/dist/ssr/BookOpen';
import { BriefcaseIcon } from '@phosphor-icons/react/dist/ssr/Briefcase';
import { BuildingsIcon } from '@phosphor-icons/react/dist/ssr/Buildings';
import { CalendarBlankIcon } from '@phosphor-icons/react/dist/ssr/CalendarBlank';
import { CalendarPlusIcon } from '@phosphor-icons/react/dist/ssr/CalendarPlus';
import { CarIcon } from '@phosphor-icons/react/dist/ssr/Car';
import { CaretUpDownIcon } from '@phosphor-icons/react/dist/ssr/CaretUpDown';
import { ChartBarIcon } from '@phosphor-icons/react/dist/ssr/ChartBar';
import { ChatCenteredDotsIcon } from '@phosphor-icons/react/dist/ssr/ChatCenteredDots';
import { CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { ClockIcon } from '@phosphor-icons/react/dist/ssr/Clock';
import { ClockCounterClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ClockCounterClockwise';
import { CloudIcon } from '@phosphor-icons/react/dist/ssr/Cloud';
import { CodepenLogoIcon } from '@phosphor-icons/react/dist/ssr/CodepenLogo';
import { CoinsIcon } from '@phosphor-icons/react/dist/ssr/Coins';
import { CopyIcon } from '@phosphor-icons/react/dist/ssr/Copy';
import { CpuIcon } from '@phosphor-icons/react/dist/ssr/Cpu';
import { CubeIcon } from '@phosphor-icons/react/dist/ssr/Cube';
import { CurrencyDollarIcon } from '@phosphor-icons/react/dist/ssr/CurrencyDollar';
import { CursorIcon } from '@phosphor-icons/react/dist/ssr/Cursor';
import { DivideIcon } from '@phosphor-icons/react/dist/ssr/Divide';
import { DotsNineIcon } from '@phosphor-icons/react/dist/ssr/DotsNine';
import { DownloadSimpleIcon } from '@phosphor-icons/react/dist/ssr/DownloadSimple';
import { EqualsIcon } from '@phosphor-icons/react/dist/ssr/Equals';
import { EyeIcon } from '@phosphor-icons/react/dist/ssr/Eye';
import { FileMagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/FileMagnifyingGlass';
import { FileTextIcon } from '@phosphor-icons/react/dist/ssr/FileText';
import { FlagIcon } from '@phosphor-icons/react/dist/ssr/Flag';
import { GearIcon } from '@phosphor-icons/react/dist/ssr/Gear';
import { GearSixIcon } from '@phosphor-icons/react/dist/ssr/GearSix';
import { GlobeIcon } from '@phosphor-icons/react/dist/ssr/Globe';
import { HardDrivesIcon } from '@phosphor-icons/react/dist/ssr/HardDrives';
import { HouseSimpleIcon } from '@phosphor-icons/react/dist/ssr/HouseSimple';
import { ImageIcon } from '@phosphor-icons/react/dist/ssr/Image';
import { InfinityIcon } from '@phosphor-icons/react/dist/ssr/Infinity';
import { InfoIcon } from '@phosphor-icons/react/dist/ssr/Info';
import { LaptopIcon } from '@phosphor-icons/react/dist/ssr/Laptop';
import { ListIcon } from '@phosphor-icons/react/dist/ssr/List';
import { ListBulletsIcon } from '@phosphor-icons/react/dist/ssr/ListBullets';
import { LockIcon } from '@phosphor-icons/react/dist/ssr/Lock';
import { LockOpenIcon } from '@phosphor-icons/react/dist/ssr/LockOpen';
import { MoonIcon } from '@phosphor-icons/react/dist/ssr/Moon';
import { NotePencilIcon } from '@phosphor-icons/react/dist/ssr/NotePencil';
import { PackageIcon } from '@phosphor-icons/react/dist/ssr/Package';
import { PenNibIcon } from '@phosphor-icons/react/dist/ssr/PenNib';
import { PushPinIcon } from '@phosphor-icons/react/dist/ssr/PushPin';
import { QuestionIcon } from '@phosphor-icons/react/dist/ssr/Question';
import { RepeatIcon } from '@phosphor-icons/react/dist/ssr/Repeat';
import { RowsIcon } from '@phosphor-icons/react/dist/ssr/Rows';
import { SealCheckIcon } from '@phosphor-icons/react/dist/ssr/SealCheck';
import { ShieldIcon } from '@phosphor-icons/react/dist/ssr/Shield';
import { SignOutIcon } from '@phosphor-icons/react/dist/ssr/SignOut';
import { SlidersHorizontalIcon } from '@phosphor-icons/react/dist/ssr/SlidersHorizontal';
import { SquaresFourIcon } from '@phosphor-icons/react/dist/ssr/SquaresFour';
import { StackIcon } from '@phosphor-icons/react/dist/ssr/Stack';
import { StarIcon } from '@phosphor-icons/react/dist/ssr/Star';
import { SunIcon } from '@phosphor-icons/react/dist/ssr/Sun';
import { TagIcon } from '@phosphor-icons/react/dist/ssr/Tag';
import { ThumbsDownIcon } from '@phosphor-icons/react/dist/ssr/ThumbsDown';
import { ThumbsUpIcon } from '@phosphor-icons/react/dist/ssr/ThumbsUp';
import { ToggleLeftIcon } from '@phosphor-icons/react/dist/ssr/ToggleLeft';
import { TrashIcon } from '@phosphor-icons/react/dist/ssr/Trash';
import { UserCheckIcon } from '@phosphor-icons/react/dist/ssr/UserCheck';
import { UsersIcon } from '@phosphor-icons/react/dist/ssr/Users';
import { WrenchIcon } from '@phosphor-icons/react/dist/ssr/Wrench';

import type { IconComponent, IconWeight } from '../utils/icon-types';
import {
  CaretDownIcon,
  CaretRightIcon,
  MinusIcon,
} from './PaddedPhosphorIcons';

const createWeightedIcon = (
  Icon: IconComponent,
  weight: IconWeight,
  displayName: string
): IconComponent => {
  const WeightedIcon: IconComponent = (props) => (
    <Icon {...props} weight={weight} />
  );

  WeightedIcon.displayName = displayName;
  return WeightedIcon;
};

/** @knipignore Used by homebase-frontend through the shared source alias. */
export const CaretRightRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CaretRightIcon,
  'regular',
  'CaretRightRegularIcon'
);

export const BinaryRegularIcon = /* @__PURE__ */ createWeightedIcon(
  BinaryIcon,
  'regular',
  'BinaryRegularIcon'
);
export const BriefcaseRegularIcon = /* @__PURE__ */ createWeightedIcon(
  BriefcaseIcon,
  'regular',
  'BriefcaseRegularIcon'
);
export const BuildingsRegularIcon = /* @__PURE__ */ createWeightedIcon(
  BuildingsIcon,
  'regular',
  'BuildingsRegularIcon'
);
export const CarRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CarIcon,
  'regular',
  'CarRegularIcon'
);
export const CaretDownRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CaretDownIcon,
  'regular',
  'CaretDownRegularIcon'
);
export const CaretUpDownRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CaretUpDownIcon,
  'regular',
  'CaretUpDownRegularIcon'
);
export const ChatCenteredDotsRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ChatCenteredDotsIcon,
  'regular',
  'ChatCenteredDotsRegularIcon'
);
/** @knipignore Used by homebase-frontend through the shared source alias. */
export const ClockCounterClockwiseRegularIcon =
  /* @__PURE__ */ createWeightedIcon(
    ClockCounterClockwiseIcon,
    'regular',
    'ClockCounterClockwiseRegularIcon'
  );
export const CodepenLogoRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CodepenLogoIcon,
  'regular',
  'CodepenLogoRegularIcon'
);
export const CodepenLogoFillIcon = /* @__PURE__ */ createWeightedIcon(
  CodepenLogoIcon,
  'fill',
  'CodepenLogoFillIcon'
);
export const CpuRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CpuIcon,
  'regular',
  'CpuRegularIcon'
);
export const CubeRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CubeIcon,
  'regular',
  'CubeRegularIcon'
);
export const CursorFillIcon = /* @__PURE__ */ createWeightedIcon(
  CursorIcon,
  'fill',
  'CursorFillIcon'
);
export const DivideRegularIcon = /* @__PURE__ */ createWeightedIcon(
  DivideIcon,
  'regular',
  'DivideRegularIcon'
);
export const EqualsRegularIcon = /* @__PURE__ */ createWeightedIcon(
  EqualsIcon,
  'regular',
  'EqualsRegularIcon'
);
/** @knipignore Used by homebase-frontend through the shared source alias. */
export const FileMagnifyingGlassRegularIcon =
  /* @__PURE__ */ createWeightedIcon(
    FileMagnifyingGlassIcon,
    'regular',
    'FileMagnifyingGlassRegularIcon'
  );
export const FlagRegularIcon = /* @__PURE__ */ createWeightedIcon(
  FlagIcon,
  'regular',
  'FlagRegularIcon'
);
export const GearRegularIcon = /* @__PURE__ */ createWeightedIcon(
  GearIcon,
  'regular',
  'GearRegularIcon'
);
export const GearSixRegularIcon = /* @__PURE__ */ createWeightedIcon(
  GearSixIcon,
  'regular',
  'GearSixRegularIcon'
);
export const GearSixFillIcon = /* @__PURE__ */ createWeightedIcon(
  GearSixIcon,
  'fill',
  'GearSixFillIcon'
);
export const GlobeRegularIcon = /* @__PURE__ */ createWeightedIcon(
  GlobeIcon,
  'regular',
  'GlobeRegularIcon'
);
export const ImageRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ImageIcon,
  'regular',
  'ImageRegularIcon'
);
export const InfinityRegularIcon = /* @__PURE__ */ createWeightedIcon(
  InfinityIcon,
  'regular',
  'InfinityRegularIcon'
);
export const InfoFillIcon = /* @__PURE__ */ createWeightedIcon(
  InfoIcon,
  'fill',
  'InfoFillIcon'
);
/** @knipignore Used by homebase-frontend through the shared source alias. */
export const InfoRegularIcon = /* @__PURE__ */ createWeightedIcon(
  InfoIcon,
  'regular',
  'InfoRegularIcon'
);
export const LaptopRegularIcon = /* @__PURE__ */ createWeightedIcon(
  LaptopIcon,
  'regular',
  'LaptopRegularIcon'
);
export const ListBulletsRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ListBulletsIcon,
  'regular',
  'ListBulletsRegularIcon'
);
export const MinusRegularIcon = /* @__PURE__ */ createWeightedIcon(
  MinusIcon,
  'regular',
  'MinusRegularIcon'
);
export const MoonRegularIcon = /* @__PURE__ */ createWeightedIcon(
  MoonIcon,
  'regular',
  'MoonRegularIcon'
);
export const PackageRegularIcon = /* @__PURE__ */ createWeightedIcon(
  PackageIcon,
  'regular',
  'PackageRegularIcon'
);
export const PackageFillIcon = /* @__PURE__ */ createWeightedIcon(
  PackageIcon,
  'fill',
  'PackageFillIcon'
);
export const PushPinRegularIcon = /* @__PURE__ */ createWeightedIcon(
  PushPinIcon,
  'regular',
  'PushPinRegularIcon'
);
export const RepeatRegularIcon = /* @__PURE__ */ createWeightedIcon(
  RepeatIcon,
  'regular',
  'RepeatRegularIcon'
);
export const ShieldRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ShieldIcon,
  'regular',
  'ShieldRegularIcon'
);
export const SignOutRegularIcon = /* @__PURE__ */ createWeightedIcon(
  SignOutIcon,
  'regular',
  'SignOutRegularIcon'
);
export const SlidersHorizontalRegularIcon = /* @__PURE__ */ createWeightedIcon(
  SlidersHorizontalIcon,
  'regular',
  'SlidersHorizontalRegularIcon'
);
export const StackRegularIcon = /* @__PURE__ */ createWeightedIcon(
  StackIcon,
  'regular',
  'StackRegularIcon'
);
/** @knipignore Used by homebase-frontend through the shared source alias. */
export const SquaresFourRegularIcon = /* @__PURE__ */ createWeightedIcon(
  SquaresFourIcon,
  'regular',
  'SquaresFourRegularIcon'
);
/** @knipignore Used by homebase-frontend through the shared source alias. */
export const StarRegularIcon = /* @__PURE__ */ createWeightedIcon(
  StarIcon,
  'regular',
  'StarRegularIcon'
);
export const SunRegularIcon = /* @__PURE__ */ createWeightedIcon(
  SunIcon,
  'regular',
  'SunRegularIcon'
);
export const TagRegularIcon = /* @__PURE__ */ createWeightedIcon(
  TagIcon,
  'regular',
  'TagRegularIcon'
);
export const ToggleLeftRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ToggleLeftIcon,
  'regular',
  'ToggleLeftRegularIcon'
);
export const WrenchRegularIcon = /* @__PURE__ */ createWeightedIcon(
  WrenchIcon,
  'regular',
  'WrenchRegularIcon'
);
export const ArrowClockwiseRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ArrowClockwiseIcon,
  'regular',
  'ArrowClockwiseRegularIcon'
);
export const ArrowCounterClockwiseRegularIcon =
  /* @__PURE__ */ createWeightedIcon(
    ArrowCounterClockwiseIcon,
    'regular',
    'ArrowCounterClockwiseRegularIcon'
  );
export const ArrowsCounterClockwiseRegularIcon =
  /* @__PURE__ */ createWeightedIcon(
    ArrowsCounterClockwiseIcon,
    'regular',
    'ArrowsCounterClockwiseRegularIcon'
  );
export const ArrowsDownUpRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ArrowsDownUpIcon,
  'regular',
  'ArrowsDownUpRegularIcon'
);
export const ArrowsOutRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ArrowsOutIcon,
  'regular',
  'ArrowsOutRegularIcon'
);
export const CalendarBlankRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CalendarBlankIcon,
  'regular',
  'CalendarBlankRegularIcon'
);
export const CalendarPlusRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CalendarPlusIcon,
  'regular',
  'CalendarPlusRegularIcon'
);
export const ChartBarRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ChartBarIcon,
  'regular',
  'ChartBarRegularIcon'
);
export const CheckCircleRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CheckCircleIcon,
  'regular',
  'CheckCircleRegularIcon'
);
export const CurrencyDollarRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CurrencyDollarIcon,
  'regular',
  'CurrencyDollarRegularIcon'
);
export const DotsNineRegularIcon = /* @__PURE__ */ createWeightedIcon(
  DotsNineIcon,
  'regular',
  'DotsNineRegularIcon'
);
export const DownloadSimpleRegularIcon = /* @__PURE__ */ createWeightedIcon(
  DownloadSimpleIcon,
  'regular',
  'DownloadSimpleRegularIcon'
);
export const EyeRegularIcon = /* @__PURE__ */ createWeightedIcon(
  EyeIcon,
  'regular',
  'EyeRegularIcon'
);
export const FileTextRegularIcon = /* @__PURE__ */ createWeightedIcon(
  FileTextIcon,
  'regular',
  'FileTextRegularIcon'
);
export const ListRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ListIcon,
  'regular',
  'ListRegularIcon'
);
export const LockOpenRegularIcon = /* @__PURE__ */ createWeightedIcon(
  LockOpenIcon,
  'regular',
  'LockOpenRegularIcon'
);
export const LockRegularIcon = /* @__PURE__ */ createWeightedIcon(
  LockIcon,
  'regular',
  'LockRegularIcon'
);
export const NotePencilRegularIcon = /* @__PURE__ */ createWeightedIcon(
  NotePencilIcon,
  'regular',
  'NotePencilRegularIcon'
);
export const PenNibRegularIcon = /* @__PURE__ */ createWeightedIcon(
  PenNibIcon,
  'regular',
  'PenNibRegularIcon'
);
export const QuestionRegularIcon = /* @__PURE__ */ createWeightedIcon(
  QuestionIcon,
  'regular',
  'QuestionRegularIcon'
);
export const RowsRegularIcon = /* @__PURE__ */ createWeightedIcon(
  RowsIcon,
  'regular',
  'RowsRegularIcon'
);
export const SealCheckRegularIcon = /* @__PURE__ */ createWeightedIcon(
  SealCheckIcon,
  'regular',
  'SealCheckRegularIcon'
);
export const TrashRegularIcon = /* @__PURE__ */ createWeightedIcon(
  TrashIcon,
  'regular',
  'TrashRegularIcon'
);
export const UserCheckRegularIcon = /* @__PURE__ */ createWeightedIcon(
  UserCheckIcon,
  'regular',
  'UserCheckRegularIcon'
);
export const UsersRegularIcon = /* @__PURE__ */ createWeightedIcon(
  UsersIcon,
  'regular',
  'UsersRegularIcon'
);
export const HardDrivesRegularIcon = /* @__PURE__ */ createWeightedIcon(
  HardDrivesIcon,
  'regular',
  'HardDrivesRegularIcon'
);
export const BookOpenRegularIcon = /* @__PURE__ */ createWeightedIcon(
  BookOpenIcon,
  'regular',
  'BookOpenRegularIcon'
);
export const ClockRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ClockIcon,
  'regular',
  'ClockRegularIcon'
);
export const CloudRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CloudIcon,
  'regular',
  'CloudRegularIcon'
);
export const CoinsRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CoinsIcon,
  'regular',
  'CoinsRegularIcon'
);
export const CopyRegularIcon = /* @__PURE__ */ createWeightedIcon(
  CopyIcon,
  'regular',
  'CopyRegularIcon'
);
export const HouseSimpleRegularIcon = /* @__PURE__ */ createWeightedIcon(
  HouseSimpleIcon,
  'regular',
  'HouseSimpleRegularIcon'
);
export const ArrowSquareOutRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ArrowSquareOutIcon,
  'regular',
  'ArrowSquareOutRegularIcon'
);
export const ThumbsUpRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ThumbsUpIcon,
  'regular',
  'ThumbsUpRegularIcon'
);
export const ThumbsDownRegularIcon = /* @__PURE__ */ createWeightedIcon(
  ThumbsDownIcon,
  'regular',
  'ThumbsDownRegularIcon'
);
