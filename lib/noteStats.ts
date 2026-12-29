import Note from "@/models/Note";
import Comment from "@/models/Comment";
import Like from "@/models/Like";
import Bookmark from "@/models/Bookmark";
import Repost from "@/models/Repost";

export async function noteStats(noteId: string){
    const [likes, comments, reposts, bookmarks, note] = 
        await Promise.all([
            Like.countDocuments({
                note: noteId
            }),
            Comment.countDocuments({
                note: noteId
            }),
            Repost.countDocuments({
                note: noteId
            }),
            Bookmark.countDocuments({
                note: noteId
            }),
            Note.findById(noteId)
                .select("views shares copies downloads engagementScore")
        ])

    if(!note) return null

    return{
        likes,
        comments,
        reposts,
        bookmarks,
        views: note.views,
        shares: note.shares,
        copies: note.copies,
        downloads: note.downloads,
        engagementScore: note.engagementScore,
        
    }

}