'use client'

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Menu, X } from "lucide-react"
import logo from "@/public/icon.png"
import { sidebarNvigationLinks, sidebarFooterLinks } from "../navigationLinks"

const MobileSidebar = () => {
    const [open, setOpen] = useState(false)

    return (
        <div className="md:hidden">
            <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={open}
                aria-controls="mobile-sidebar"
                onClick={() => setOpen(true)}
                className="rounded-lg p-2 hover:bg-surface-secondary"
            >
                <Menu size={24} />
            </button>
            {open && (
                <div className="fixed inset-0 z-[200]">
                    <button
                        type="button"
                        aria-label="Close navigation menu"
                        onClick={() => setOpen(false)}
                        className="absolute inset-0 bg-black/50"
                    />
                    <aside
                        id="mobile-sidebar"
                        className="relative z-10 flex h-full w-[min(20rem,85vw)] flex-col border-r border-border bg-background p-4 shadow-xl"
                    >
                        <div className="mb-8 flex items-center justify-between px-2">
                            <div className="flex items-center gap-3">
                                <Image src={logo} width={32} alt="Wryta logo" />
                                <span className="text-2xl font-bold">Wryta</span>
                            </div>
                            <button
                                type="button"
                                aria-label="Close navigation menu"
                                onClick={() => setOpen(false)}
                                className="rounded-lg p-2 hover:bg-surface-secondary"
                            >
                                <X size={24} />
                            </button>
                        </div>
                        <nav className="flex flex-col gap-2">
                            {sidebarNvigationLinks.map(({ name, link, icon: Icon }) => (
                                <Link
                                    key={name}
                                    href={link}
                                    onClick={() => setOpen(false)}
                                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-lg hover:bg-surface-elevated"
                                >
                                    <Icon size={22} />
                                    {name}
                                </Link>
                            ))}
                        </nav>
                        <nav className="mt-auto flex flex-col gap-1 border-t border-border pt-3">
                            {sidebarFooterLinks.map(({ name, link, icon: Icon }) => (
                                <Link
                                    key={name}
                                    href={link}
                                    onClick={() => setOpen(false)}
                                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-lg hover:bg-surface-elevated"
                                >
                                    <Icon size={22} />
                                    {name}
                                </Link>
                            ))}
                        </nav>
                    </aside>
                </div>
            )}
        </div>
    )
}

export default MobileSidebar
