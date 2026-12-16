/** Đàn quái (F4b FR2): chỉ một thành viên được tấn công tại một thời điểm (token). */
export class Flock {
  private readonly members: string[] = [];
  private holder: string | null = null;

  /** Thêm thành viên (nếu chưa có), trả thứ tự tham gia. */
  join(id: string): number {
    const i = this.members.indexOf(id);
    if (i >= 0) return i;
    this.members.push(id);
    return this.members.length - 1;
  }

  /** Xin token; thành công khi chưa ai giữ hoặc chính mình đang giữ. */
  tryAcquire(id: string): boolean {
    if (this.holder === null || this.holder === id) {
      this.holder = id;
      return true;
    }
    return false;
  }

  release(id: string): void {
    if (this.holder === id) this.holder = null;
  }
}
