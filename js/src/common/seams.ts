import { override } from 'flarum/common/extend';
import { number } from './install';

/**
 * The one core count that is turned into text before Mithril sees it: the discussion list's reply
 * badge ("12", "1.2K") goes through abbreviateNumber, which builds a string with toFixed.
 */
export default function coreSeams() {
  override('flarum/forum/components/DiscussionListItem', 'replyCountItem', function (original: () => any) {
    const vnode = original();
    if (vnode?.attrs && typeof vnode.attrs.label === 'string') vnode.attrs.label = number(vnode.attrs.label);

    return vnode;
  });
}
