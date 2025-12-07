import Link from "next/link";
import { ImageIcon, Music, Video, Music2 } from "lucide-react";
import { ModeToggle } from "@/components/theme-mode";
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from "@/components/ui/navigation-menu";

export function Navbar() {
    return (

        <div className="flex justify-center items-center mt-5">
            <nav className="fixed flex items-center justify-between rounded-xl border bg-white/10 backdrop-blur-md px-4 py-3 shadow-none max-w-[90vw] lg:max-w-3xl w-full z-9">
                <Link href="/" className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-white">
                        WBM
                    </div>
                    <div className="text-left text-sm">
                        <p className="text-sm font-semibold text-foreground">Web Based Media</p>
                    </div>
                </Link>
                <div className="flex items-center gap-2">
                    <NavigationMenu>
                        <NavigationMenuList>
                            <NavigationMenuItem>
                                <NavigationMenuTrigger className="!bg-transparent">
                                    <ImageIcon className="h-4 w-4 mr-2" />
                                    Image
                                </NavigationMenuTrigger>
                                <NavigationMenuContent className="min-w-[200px]">
                                    <NavigationMenuLink asChild>
                                        <Link href="/image-compress" className="flex flex-row items-center gap-2">
                                            <ImageIcon className="h-4 w-4" />
                                            Compress Images
                                        </Link>
                                    </NavigationMenuLink>
                                    <NavigationMenuLink asChild>
                                        <Link href="/image-convert" className="flex flex-row items-center gap-2">
                                            <ImageIcon className="h-4 w-4" />
                                            Convert Images
                                        </Link>
                                    </NavigationMenuLink>
                                </NavigationMenuContent>
                            </NavigationMenuItem>
                            <NavigationMenuItem>
                                <NavigationMenuTrigger className="!bg-transparent">
                                    <Music className="h-4 w-4 mr-2" />
                                    Audio
                                </NavigationMenuTrigger>
                                <NavigationMenuContent className="min-w-[200px]">
                                    <NavigationMenuLink asChild>
                                        <Link href="/audio-compress" className="flex flex-row items-center gap-2">
                                            <Music className="h-4 w-4" />
                                            Compress Audio
                                        </Link>
                                    </NavigationMenuLink>
                                    <NavigationMenuLink asChild>
                                        <Link href="/audio-convert" className="flex flex-row items-center gap-2">
                                            <Music className="h-4 w-4" />
                                            Convert Audio
                                        </Link>
                                    </NavigationMenuLink>
                                </NavigationMenuContent>
                            </NavigationMenuItem>
                            <NavigationMenuItem>
                                <NavigationMenuTrigger className="!bg-transparent">
                                    <Video className="h-4 w-4 mr-2" />
                                    Video
                                </NavigationMenuTrigger>
                                <NavigationMenuContent className="min-w-[200px]">
                                    <NavigationMenuLink asChild>
                                        <Link href="/video-compress" className="flex flex-row items-center gap-2">
                                            <Video className="h-4 w-4" />
                                            Compress Video
                                        </Link>
                                    </NavigationMenuLink>
                                    <NavigationMenuLink asChild>
                                        <Link href="/video-convert" className="flex flex-row items-center gap-2">
                                            <Video className="h-4 w-4" />
                                            Convert Video
                                        </Link>
                                    </NavigationMenuLink>
                                    <NavigationMenuLink asChild>
                                        <Link href="/video-to-audio" className="flex flex-row items-center gap-2">
                                            <Music2 className="h-4 w-4" />
                                            Video to Audio
                                        </Link>
                                    </NavigationMenuLink>
                                </NavigationMenuContent>
                            </NavigationMenuItem>
                        </NavigationMenuList>
                    </NavigationMenu>
                    <ModeToggle />
                </div>
            </nav>
        </div>

    )
}