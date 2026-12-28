import Image from "next/image"
import { Camera, Ellipsis, Share } from "lucide-react"
import profileImg from '@/public/profile.jpeg'

interface ProfileHeaderProps{
    username: string
}

const ProfileActionBtn = () => (
    <>
        <button
            className="w-44 md:w-full text-sm bg-surface py-2 px-6 border border-border rounded-4xl cursor-pointer hover:border-white transition-all duration-300"
        >
            Edit Profile
        </button>
        <button
            className="bg-surface p-2.5 border-2 border-border rounded-4xl cursor-pointer hover:border-white transition-all duration-300"
        >
            <Share size={16} />
        </button>
        <button
            className="bg-surface p-2.5 border-2 border-border rounded-4xl cursor-pointer hover:border-white transition-all duration-300"
        >
            <Ellipsis size={16} />
        </button>
    </>
)

const ProfileStatItems = () => (
    <div className="w-full md:w-[70%] grid grid-cols-4 gap-20  items-center px-6 md:p-4">
        <div className="flex flex-col items-center">
            <span className="font-semibold">40</span>
            <span className="text-muted text-sm">Notes</span>
        </div>
        <div className="flex flex-col items-center">
            <span className="font-semibold">40</span>
            <span className="text-muted text-sm">Public</span>
        </div>
        <div className="flex flex-col items-center">
            <span className="font-semibold">22</span>
            <span className="text-muted text-sm">Followers</span>
        </div>
        <div className="flex flex-col items-center">
            <span className="font-semibold">4</span>
            <span className="text-muted text-sm">Following</span>
        </div>
    </div>
)

const ProfileHeader = async ({username}: ProfileHeaderProps) => {
//   console.log(username)

//   await new Promise((resolve) => setTimeout(resolve, 3000));

    return (
        <div className="flex flex-col w-full p-2 md:p-4 items-center gap-2 border-b border-border">
            <div className="flex flex-row w-full items-center md:gap-3">
                {/* Image Side */}
                <div className="md:flex md:items-center px-4">
                    <div className="relative w-20 h-20 md:w-40 md:h-40">
                        <Image src={profileImg} width={160} height={160} className="w-20 h-20 md:w-40 md:h-40 rounded-full outline-2 md:outline-4 outline-border outline-offset-1 p-0.5" alt="Profile Pic" />
                        <div className="bg-background p-2 border border-border rounded-full absolute bottom-0 right-0">
                            <Camera size={18} />
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex flex-col">
                        {/* Top Buttons, Name & Username */}
                        <div className="flex justify-between md:items-center">
                            <div>
                                <h1 className="text-xl md:text-2xl font-semibold text-foreground capitalize">{username}</h1>
                                <h3 className="md:text-lg font-medium text-muted">@{username}</h3>
                            </div>
                            <div className="hidden md:flex items-center gap-3 ">
                                <ProfileActionBtn />
                            </div>
                        </div>

                        <p className="hidden md:line-clamp-2 mt-4 text-sm w-[70%]">Lorem, ipsum dolor sit amet consectetur adipisicing elit. Architecto voluptates corrupti sunt perferendis quos doloribus harum mollitia rem quibusdam molestias, quod, nostrum deserunt eveniet ratione dolor expedita exercitationem libero? Enim.</p>
                        <div className="hidden md:flex">
                            <ProfileStatItems />
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex md:hidden">
                <ProfileStatItems />
            </div>

            <p className="line-clamp-2 md:hidden text-xs md:text-sm w-full">Lorem, ipsum dolor sit amet consectetur adipisicing elit. Architecto voluptates corrupti sunt perferendis quos doloribus harum mollitia rem quibusdam molestias, quod, nostrum deserunt eveniet ratione dolor expedita exercitationem libero? Enim.</p>
            
            <div className="flex md:hidden justify-between items-center gap-3 mt-1">
                <ProfileActionBtn />
            </div>
            
        </div>
    )
}

export default ProfileHeader