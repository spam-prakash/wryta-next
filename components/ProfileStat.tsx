import Image from "next/image"
import { Camera, Ellipsis, Share } from "lucide-react"
import profileImg from '@/public/profile.jpeg'
const ProfileStat = () => {
    return (
        <div className="flex flex-row w-full h-[40vh] border border-border p-4 items-center gap-4">
            <div className="h-full flex items-center p-4">
                <div className="relative w-40 h-40">
                    <Image src={profileImg} width={40} height={40} className="w-40 h-40 rounded-full outline-4 outline-border outline-offset-1 p-0.5" alt="Profile Pic" />
                    <div className="bg-background p-2 border border-border rounded-full absolute bottom-0 right-0">
                        <Camera />
                    </div>
                </div>
            </div>

            <div className="flex flex-col justify-between">
                <div className="flex flex-col">
                    <div className="flex justify-between items-center">
                        <div>
                            <h1 className="text-2xl font-semibold text-foreground">Prakash</h1>
                            <h3 className="text-lg font-medium text-muted">@akash</h3>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                className="text-sm bg-surface py-2 px-6 border border-border rounded-4xl cursor-pointer hover:border-white transition-all duration-300"
                            >
                                Edit Profile
                            </button>
                            <button 
                                className="bg-surface p-2.5 border-2 border-border rounded-4xl cursor-pointer hover:border-white transition-all duration-300"
                            > 
                                <Share size={16}/>
                            </button>
                            <button 
                                className="bg-surface p-2.5 border-2 border-border rounded-4xl cursor-pointer hover:border-white transition-all duration-300"
                            > 
                                <Ellipsis size={16}/>
                            </button>
                        </div>
                    </div>

                    <p className="mt-4 text-sm w-[70%]">Lorem, ipsum dolor sit amet consectetur adipisicing elit. Architecto voluptates corrupti sunt perferendis quos doloribus harum mollitia rem quibusdam molestias, quod, nostrum deserunt eveniet ratione dolor expedita exercitationem libero? Enim.</p>
                </div>
            </div>
        </div>
    )
}

export default ProfileStat