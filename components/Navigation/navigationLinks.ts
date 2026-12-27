import {
    Bell,
    Bookmark,
    CirclePlus,
    House,
    Info,
    LogOut,
    Search,
    Settings,
    User,
    type LucideIcon,
} from "lucide-react"

export type NavigationItem = {
    name: string
    link: string
    icon: LucideIcon
}

export const sidebarNvigationLinks: NavigationItem[] = [
    { name: "Home", link: "/", icon: House },
    { name: "Notifications", link: "/notifications", icon: Bell },
    { name: "Create", link: "/create", icon: CirclePlus },
    { name: "Bookmarks", link: "/bookmarks", icon: Bookmark },
    { name: "Profile", link: "/profile", icon: User },
]

export const sidebarFooterLinks: NavigationItem[] = [
    { name: "About", link: "/about", icon: Info },
    { name: "Setting", link: "/setting", icon: Settings },
    { name: "Logout", link: "/logout", icon: LogOut },
]

export const bottomNavigationLinks: NavigationItem[] = [
        { name: "Home", link: "/", icon: House },
        { name: "Search", link: "/search", icon: Search },
        { name: "Create", link: "/create", icon: CirclePlus },
        // { name: "Setting", link: "/setting", icon: Settings },
        { name: "Notifications", link: "/notifications", icon: Bell },
        { name: "Profile", link: "/profile", icon: User },
    ]
